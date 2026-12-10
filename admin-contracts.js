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
  let root=null,templates=[],contracts=[],signedDocuments=[],adminSignatures=[],activeTab='new',signingStatusTimer=null;
  const vars=['NOMBRE_COMPLETO','DOCUMENTO','DOMICILIO_COMPLETO','NACIONALIDAD','CUIT_CUIL','FECHA_CONTRATO','DIA_INICIO','MES_INICIO','ANIO_INICIO'];
  const styles=`
    .gxc-wrap{display:grid;gap:16px;color:#f3f4f6}.gxc-top{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}.gxc-tabs{display:flex;gap:7px;flex-wrap:wrap}.gxc-tab,.gxc-btn{border:1px solid #343941;border-radius:10px;background:#15181d;color:#e8ebef;padding:10px 13px;font-weight:700;cursor:pointer}.gxc-tab.active,.gxc-btn.primary{background:#e6e7e9;color:#090a0b;border-color:#e6e7e9}.gxc-panel{border:1px solid #30343b;background:#0d0f12;border-radius:15px;padding:17px}.gxc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.gxc-field{display:grid;gap:6px;min-width:0}.gxc-field.full{grid-column:1/-1}.gxc-field label{font-size:12px;color:#aeb5bf}.gxc-field input,.gxc-field select,.gxc-field textarea{width:100%;min-width:0;background:#080a0d;border:1px solid #39404a;border-radius:9px;padding:11px;color:#f5f6f8}.gxc-field textarea{min-height:180px;resize:vertical;line-height:1.5}.gxc-field textarea.gxc-template-body{min-height:430px;font-family:ui-monospace,monospace;font-size:12px}.gxc-muted{color:#9ba3af;font-size:12px;line-height:1.55}.gxc-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:14px}.gxc-list{display:grid;gap:9px}.gxc-row{display:flex;justify-content:space-between;align-items:center;gap:12px;border:1px solid #2b3038;border-radius:11px;padding:12px;background:#101318}.gxc-row strong{display:block;font-size:13px}.gxc-row small{display:block;color:#9ba3af;margin-top:4px}.gxc-empty{border:1px dashed #39404a;border-radius:12px;padding:25px;text-align:center;color:#9ba3af}.gxc-status{font-size:10px;border:1px solid #46505c;border-radius:99px;padding:5px 8px;color:#c9d0d9;white-space:nowrap}.gxc-note{padding:11px;border:1px solid #6b552b;background:#1c180f;border-radius:10px;color:#e5d3a4;font-size:12px;line-height:1.5;margin-bottom:12px}
    .gxc-signature-pad{touch-action:none}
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
    .gxc-document .signature-line{margin:0 0 8px;font-size:12px}.gxc-document .signature-image-slot{height:92px;width:100%;display:flex;align-items:flex-end;overflow:hidden}.gxc-document .signature-image-slot img{display:block;width:320px;height:86px;max-width:100%;object-fit:contain;object-position:left bottom}.gxc-document .signature-block{min-height:110px}
    .gxc-document .sig-gap{height:5px}
    .gxc-document-footer{min-height:66px;padding:16px 22px;background:linear-gradient(110deg,#101112,#292a2b 50%,#101112);border-top:4px solid #e4b34e;color:#eee;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px}
    @media(max-width:650px){.gxc-preview-overlay{padding:8px}.gxc-document-header{min-height:82px;padding:12px 14px}.gxc-document-header img{width:54%;max-height:55px}.gxc-document-nit{font-size:10px}.gxc-document-content{padding:22px 18px 28px;font-size:12px}.gxc-document .doc-title{font-size:16px}.gxc-document .doc-subtitle{font-size:12px}.gxc-document .signature-table td{padding-right:8px}.gxc-document .signature-table td+td{padding-left:8px}.gxc-document .signature-line{margin:0 0 8px;font-size:10px}.gxc-document .signature-image-slot{height:76px}.gxc-document .signature-image-slot img{width:270px;height:70px}.gxc-document-footer{font-size:11px;min-height:58px}}
    @media(max-width:650px){.gxc-grid{grid-template-columns:1fr}.gxc-field.full{grid-column:auto}.gxc-row{align-items:flex-start;flex-direction:column}.gxc-actions{justify-content:stretch}.gxc-actions button{flex:1}}`;
  function installStyles(){if(document.getElementById('gxc-styles'))return;const st=document.createElement('style');st.id='gxc-styles';st.textContent=styles;document.head.appendChild(st);}
  function shell(){root.innerHTML=`<div class="gxc-wrap"><div class="gxc-top"><div><h2 style="margin:0 0 5px">Gestión de contratos</h2><div class="gxc-muted">Plantillas, generación de documentos e historial administrativo</div></div><span class="gxc-status">Solo ADMIN</span></div><div class="gxc-tabs"><button class="gxc-tab" data-tab="new">＋ Generar contrato</button><button class="gxc-tab" data-tab="templates">Plantillas</button><button class="gxc-tab" data-tab="history">Historial</button></div><div id="gxc-content"></div></div>`;root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;renderTab()});}
  async function load(){const c=client();if(!c)throw new Error('No está disponible la conexión segura con Supabase.');const [t,h,d,a]=await Promise.all([c.from('gx_contract_templates').select('*').order('created_at',{ascending:false}),c.from('gx_contracts').select('*').order('created_at',{ascending:false}).limit(100),c.from('gx_contract_signed_documents').select('id,contract_id,storage_path,sha256,verification_code,signed_at,signature_method').order('signed_at',{ascending:false}),c.from('gx_contract_admin_signatures').select('id,contract_id,signer_name,verified_email,storage_path,signature_sha256,signature_method,accepted_at,otp_verified_at').order('created_at',{ascending:false})]);if(t.error)throw t.error;if(h.error)throw h.error;if(d.error&&!['42P01','PGRST205'].includes(d.error.code))throw d.error;if(a.error)throw a.error;templates=t.data||[];contracts=h.data||[];signedDocuments=d.error?[]:(d.data||[]);adminSignatures=a.data||[];}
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
    return `<div class="gxc-panel"><div class="gxc-note">El contrato se generará y podrás revisarlo directamente aquí en el portal. La generación no equivale a firma electrónica.</div><form id="gxc-new-form"><div class="gxc-grid"><div class="gxc-field full"><label>Plantilla contractual</label><select name="template_id" required>${activeTemplates.map(t=>`<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></div>${field('party_name','Nombre completo','text',false,true)}${field('party_document','Documento de identidad','text',false,true)}${field('party_nationality','Nacionalidad (si aplica)')}${field('party_tax_id','CUIT/CUIL (si aplica)')}${field('party_email','Correo electrónico','email')}${field('party_address','Dirección','text')}${field('cargo','Cargo / servicio')}${field('start_date','Fecha de inicio','date',false,true,today())}${field('end_date','Fecha de finalización (si aplica)','date')}${field('ciudad_firma','Ciudad de firma','text',false,false,'Medellín, Antioquia')}${field('vigencia','Vigencia','text',false,false,'Indefinida, salvo terminación conforme al contrato')}${field('remuneracion','Remuneración y forma de pago','text',true)}<div class="gxc-field full"><label>Obligaciones específicas / condiciones particulares</label><textarea name="obligaciones_especificas" placeholder="Incluye las condiciones particulares de este contrato"></textarea></div><div class="gxc-field full"><label>Texto de la plantilla</label><div class="gxc-muted">Los campos se reemplazan automáticamente. Variables disponibles: ${vars.map(v=>'{{'+v+'}}').join(', ')}</div></div></div><div class="gxc-actions"><button class="gxc-btn primary" type="submit">Generar contrato</button></div></form></div>`;
  }
  function templatesView(){return `<div class="gxc-panel"><h3 style="margin-top:0">Crear o editar plantilla</h3><form id="gxc-template-form"><input type="hidden" name="id"><div class="gxc-grid"><div class="gxc-field"><label>Nombre de la plantilla</label><input name="name" required value="Contrato de prestación de servicios — Manager (base editable)"></div><div class="gxc-field"><label>Descripción</label><input name="description" value="Plantilla inicial editable. Revisar y ajustar contra el contrato aprobado antes de usar."></div><div class="gxc-field full"><label>Contenido contractual</label><textarea class="gxc-template-body" name="body" required placeholder="Escribe aquí el contrato e incluye variables como {{NOMBRE_COMPLETO}} y {{DOCUMENTO}}">${esc(defaultBody)}</textarea></div></div><div class="gxc-actions"><button type="button" class="gxc-btn" data-reset-template>Limpiar</button><button class="gxc-btn primary" type="submit">Guardar plantilla</button></div></form></div><div class="gxc-panel"><h3 style="margin-top:0">Plantillas guardadas</h3><div class="gxc-list">${templates.length?templates.map(t=>`<div class="gxc-row"><div><strong>${esc(t.name)}</strong><small>${esc(t.description||'Sin descripción')} · ${t.active?'Activa':'Inactiva'}</small></div><div class="gxc-actions" style="margin:0"><button class="gxc-btn" data-edit-template="${t.id}">Editar</button><button class="gxc-btn" data-delete-template="${t.id}">Eliminar</button><button class="gxc-btn" data-toggle-template="${t.id}">${t.active?'Desactivar':'Activar'}</button></div></div>`).join(''):'<div class="gxc-empty">Aún no hay plantillas.</div>'}</div></div>`;}
  function historyView(){return `<div class="gxc-panel"><h3 style="margin-top:0">Contratos generados</h3><div class="gxc-list">${contracts.length?contracts.map(c=>{const signed=signedDocuments.some(d=>d.contract_id===c.id);const adminSigned=adminSignatures.some(d=>d.contract_id===c.id);const status=signed?'Firmado por ambas partes':c.status==='cancelled'?'Anulado · Reemplazado por nueva versión':adminSigned?'Firmado por Grayxon · Pendiente contratista':c.status;return `<div class="gxc-row"><div><strong>${esc(c.contract_number)} · ${esc(c.party_name)}</strong><small>${esc(c.template_name)} · ${esc(c.party_document)} · ${new Date(c.created_at).toLocaleDateString('es-CO')} · ${adminSigned?'Firma de Grayxon verificada':''}</small></div><div class="gxc-actions" style="margin:0"><span class="gxc-status">${esc(status)}</span><button class="gxc-btn" data-view-contract="${c.id}">Ver contrato</button>${!signed&&!adminSigned&&c.status==='generated'?`<button class="gxc-btn" data-edit-contract="${c.id}">Editar</button>`:''}${signed?`<button class="gxc-btn" data-download-signed="${c.id}">Abrir firmado</button>`:c.status==='cancelled'?'':adminSigned&&['admin_signed','sent'].includes(c.status)?`<button class="gxc-btn" data-cancel-contract="${c.id}">Anular contrato</button>`:!adminSigned?`<button class="gxc-btn" data-delete-contract="${c.id}">Eliminar</button>`:''}</div></div>`}).join(''):'<div class="gxc-empty">Todavía no se han generado contratos.</div>'}</div></div>`;}
  function bindTab(){
    $(root,'[data-go-templates]')?.addEventListener('click',()=>{activeTab='templates';renderTab()});
    $(root,'[data-reset-template]')?.addEventListener('click',()=>{$(root,'#gxc-template-form').reset();$(root,'#gxc-template-form [name=id]').value=''});
    $(root,'#gxc-template-form')?.addEventListener('submit',saveTemplate);
    root.querySelectorAll('[data-edit-template]').forEach(b=>b.onclick=()=>editTemplate(b.dataset.editTemplate));
    root.querySelectorAll('[data-toggle-template]').forEach(b=>b.onclick=()=>toggleTemplate(b.dataset.toggleTemplate));
    root.querySelectorAll('[data-delete-template]').forEach(b=>b.onclick=()=>deleteTemplate(b.dataset.deleteTemplate));
    root.querySelectorAll('[data-delete-contract]').forEach(b=>b.onclick=()=>deleteContract(b.dataset.deleteContract));
    root.querySelectorAll('[data-cancel-contract]').forEach(b=>b.onclick=()=>cancelContract(b.dataset.cancelContract));
    $(root,'#gxc-new-form')?.addEventListener('submit',generateContract);
    root.querySelectorAll('[data-view-contract]').forEach(b=>b.onclick=()=>showSavedContract(b.dataset.viewContract));
    root.querySelectorAll('[data-edit-contract]').forEach(b=>b.onclick=()=>editGeneratedContract(b.dataset.editContract));
    root.querySelectorAll('[data-download-signed]').forEach(b=>b.onclick=()=>downloadSignedDocument(b.dataset.downloadSigned,b));
    root.querySelectorAll('[data-send-contract]').forEach(b=>b.onclick=()=>sendContractEmail(b.dataset.sendContract));
  }
  async function saveTemplate(e){e.preventDefault();const f=new FormData(e.currentTarget),id=f.get('id');const payload={name:f.get('name').trim(),description:f.get('description').trim()||null,body:f.get('body'),updated_at:new Date().toISOString()};const q=id?client().from('gx_contract_templates').update(payload).eq('id',id):client().from('gx_contract_templates').insert(payload);const {error}=await q;if(error)return alert(error.message);await refresh();alert('Plantilla guardada correctamente.');}
  function editTemplate(id){const t=templates.find(x=>x.id===id);if(!t)return;const f=$(root,'#gxc-template-form');for(const k of ['id','name','description','body'])f.elements[k].value=t[k]||'';f.scrollIntoView({behavior:'smooth',block:'start'});}
  async function toggleTemplate(id){const t=templates.find(x=>x.id===id);if(!t)return;const {error}=await client().from('gx_contract_templates').update({active:!t.active,updated_at:new Date().toISOString()}).eq('id',id);if(error)return alert(error.message);await refresh();}
  function canEditGeneratedContract(c){
    return !!c&&c.status==='generated'&&!signedDocuments.some(d=>d.contract_id===c.id)&&!adminSignatures.some(d=>d.contract_id===c.id);
  }
  function editGeneratedContract(id){
    const c=contracts.find(x=>x.id===id);
    if(!canEditGeneratedContract(c))return alert('Este contrato ya inició el proceso de firma y no puede modificarse. Genera una nueva versión si necesitas cambiarlo.');
    root.querySelector('.gxc-preview-overlay')?.remove();
    const modal=document.createElement('div');modal.className='gxc-preview-overlay';modal.style.zIndex='10001';
    modal.innerHTML=`<div class="gxc-panel" style="width:min(100%,900px);margin:auto;max-height:92vh;overflow:auto">
      <div class="gxc-top"><div><h3 style="margin:0 0 5px">Editar contrato generado</h3><div class="gxc-muted">${esc(c.contract_number)} · Los cambios solo se guardan antes de iniciar la firma.</div></div><button type="button" class="gxc-btn" data-edit-close>Cerrar</button></div>
      <form data-contract-edit-form><div class="gxc-grid" style="margin-top:16px">
        <div class="gxc-field"><label>Nombre completo</label><input name="party_name" required value="${esc(c.party_name)}"></div>
        <div class="gxc-field"><label>Documento</label><input name="party_document" required value="${esc(c.party_document)}"></div>
        <div class="gxc-field"><label>Correo del contratista</label><input name="party_email" type="email" value="${esc(c.party_email||'')}"></div>
        <div class="gxc-field"><label>Domicilio</label><input name="party_address" value="${esc(c.party_address||'')}"></div>
        <div class="gxc-field full"><label>Contenido completo del contrato</label><textarea name="rendered_body" class="gxc-template-body" style="min-height:52vh" required>${esc(c.rendered_body||'')}</textarea><div class="gxc-muted">Puedes corregir cláusulas, nombres, datos y redacción. Revisa el documento completo antes de guardar.</div></div>
      </div><div class="gxc-actions"><button type="button" class="gxc-btn" data-edit-cancel>Cancelar</button><button type="submit" class="gxc-btn primary">Guardar cambios</button></div></form></div>`;
    root.appendChild(modal);
    const close=()=>modal.remove();
    modal.querySelector('[data-edit-close]').onclick=close;
    modal.querySelector('[data-edit-cancel]').onclick=close;
    modal.addEventListener('click',event=>{if(event.target===modal)close();});
    modal.querySelector('[data-contract-edit-form]').addEventListener('submit',async event=>{
      event.preventDefault();
      const form=event.currentTarget,fd=new FormData(form),save=form.querySelector('button[type="submit"]');
      const partyName=String(fd.get('party_name')||'').trim(),partyDocument=String(fd.get('party_document')||'').trim();
      const body=String(fd.get('rendered_body')||'').trim();
      if(!partyName||!partyDocument||!body)return alert('Completa el nombre, documento y contenido del contrato.');
      save.disabled=true;
      try{
        const {data,error}=await client().functions.invoke('grayxon-sign-edit',{body:{
          contract_id:id,
          party_name:partyName,
          party_document:partyDocument,
          party_email:String(fd.get('party_email')||'').trim(),
          party_address:String(fd.get('party_address')||'').trim(),
          rendered_body:body
        }});
        if(error)throw error;
        if(data?.error)throw new Error(data.error);
        if(!data?.ok)throw new Error('El servidor no confirmó el guardado.');
        close();await refresh();
        const updated=contracts.find(item=>item.id===id);if(updated)showContractPreview(updated);
      }catch(error){alert('No fue posible guardar los cambios: '+(error.message||'Error desconocido'));}
      finally{save.disabled=false;}
    });
  }
  async function cancelContract(id){
    const c=contracts.find(x=>x.id===id);if(!c)return;
    if(!confirm('¿Anular el contrato '+c.contract_number+' de '+c.party_name+'? Se revocará la invitación pendiente y ya no podrá firmarse. Se conservarán el contrato, la firma de Grayxon y todo el historial como evidencia.'))return;
    const button=root.querySelector('[data-cancel-contract="'+id+'"]');
    if(button)button.disabled=true;
    const {data,error}=await client().rpc('gx_admin_cancel_contract',{p_contract_id:id});
    if(error){if(button)button.disabled=false;return alert('No fue posible anular el contrato: '+error.message);}
    await refresh();
    alert('Contrato anulado. La invitación anterior quedó revocada y se conservó el historial.');
  }
  async function deleteContract(id){
    const c=contracts.find(x=>x.id===id);if(!c)return;
    if(!confirm('¿Eliminar DEFINITIVAMENTE el contrato '+c.contract_number+' de '+c.party_name+' y todos sus datos de prueba en Grayxon Sign? Se borrarán invitaciones, códigos OTP, eventos, firmas y PDF asociados. Esta acción no se puede deshacer.'))return;
    const {data:paths,error}=await client().rpc('gx_admin_delete_contract',{p_contract_id:id});
    if(error)return alert('No fue posible eliminar el contrato: '+error.message);
    let storageWarning='';
    const files=Array.isArray(paths)?paths.filter(Boolean):[];
    if(files.length){
      const {error:storageError}=await client().storage.from('gx-contract-documents').remove(files);
      if(storageError)storageWarning='\n\nAdvertencia: los registros se eliminaron, pero algunos archivos almacenados podrían requerir limpieza: '+storageError.message;
    }
    await refresh();alert('Contrato y registros asociados eliminados.'+storageWarning);
  }
  async function deleteTemplate(id){
    const t=templates.find(x=>x.id===id);if(!t)return;
    const linked=contracts.filter(c=>c.template_id===id).length;
    const message=linked?'Esta plantilla está asociada a '+linked+' contrato(s). Se eliminará la plantilla, pero los contratos históricos se conservarán sin vínculo a ella. ¿Continuar?':'¿Eliminar definitivamente la plantilla «'+t.name+'»? Esta acción no se puede deshacer.';
    if(!confirm(message))return;
    const db=client();
    if(linked){const {error:unlinkError}=await db.from('gx_contracts').update({template_id:null}).eq('template_id',id);if(unlinkError)return alert('No se pudo desvincular la plantilla de los contratos históricos: '+unlinkError.message);}
    const {error}=await db.from('gx_contract_templates').delete().eq('id',id);
    if(error)return alert('No fue posible eliminar la plantilla: '+error.message);
    await refresh();alert('Plantilla eliminada. Los contratos históricos se conservaron.');
  }
  async function generateContract(e){
    e.preventDefault();
    const f=new FormData(e.currentTarget),template=templates.find(t=>t.id===f.get('template_id'));
    if(!template)return alert('Selecciona una plantilla activa.');
    const startDate=new Date(String(f.get('start_date'))+'T12:00:00');
    const values={NOMBRE_COMPLETO:f.get('party_name'),DOCUMENTO:f.get('party_document'),DOMICILIO_COMPLETO:f.get('party_address'),NACIONALIDAD:f.get('party_nationality'),CUIT_CUIL:f.get('party_tax_id'),FECHA_CONTRATO:new Date().toLocaleDateString('es-CO'),DIA_INICIO:startDate.toLocaleDateString('es-CO',{day:'2-digit'}),MES_INICIO:startDate.toLocaleDateString('es-CO',{month:'long'}),ANIO_INICIO:startDate.toLocaleDateString('es-CO',{year:'numeric'})};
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
  async function downloadSignedDocument(contractId,button){
    const doc=signedDocuments.find(d=>d.contract_id===contractId);
    if(!doc)return alert('No encontramos el documento firmado.');
    button.disabled=true;
    try{
      const {data,error}=await client().storage.from('gx-contract-documents').createSignedUrl(doc.storage_path,60);
      if(error)throw error;
      if(!data?.signedUrl)throw new Error('No se pudo generar el enlace temporal.');
      window.location.assign(data.signedUrl);
    }catch(error){alert('No fue posible abrir el contrato firmado: '+(error.message||''));}
    finally{button.disabled=false;}
  }
  function sendContractEmail(id){const c=contracts.find(x=>x.id===id);if(!c?.party_email)return alert('Este contrato no tiene un correo de destinatario.');showContractPreview(c);}
  function showSavedContract(id){const c=contracts.find(x=>x.id===id);if(c)showContractPreview(c);}
  async function showContractPreview(c){
    const previous=root.querySelector('.gxc-preview-overlay');
    if(previous){if(previous.dataset.previewUrl)URL.revokeObjectURL(previous.dataset.previewUrl);previous.remove();}
    const signedRecord=signedDocuments.find(s=>s.contract_id===c.id);
    const adminSignatureRecord=adminSignatures.find(s=>s.contract_id===c.id);
    const overlay=document.createElement('div');
    overlay.className='gxc-preview-overlay';
    overlay.dataset.contractId=c.id;
    overlay.innerHTML='<div class="gxc-preview-shell"><div class="gxc-preview-toolbar"><div><strong>'+(signedRecord?'Documento firmado por ambas partes':'Vista previa real del contrato')+'</strong><div class="gxc-muted">'+esc(c.contract_number)+' · '+esc(c.party_name)+(signedRecord?'<br>Firma de Grayxon y del contratista verificadas':'<br>Documento paginado en PDF · Aún no firmado por el contratista')+'</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">'+(canEditGeneratedContract(c)?'<button type="button" class="gxc-btn" data-preview-edit>Editar contrato</button>':'')+(signedRecord?'<button type="button" class="gxc-btn primary" data-download-final>Descargar PDF firmado</button>':String(c.status).toLowerCase()==='cancelled'?'':'<button type="button" class="gxc-btn primary" data-sign-send>'+(adminSignatureRecord?'Enviar invitación de firma':'Firmar como representante legal')+'</button>')+'<button type="button" class="gxc-btn" data-close-preview>Cerrar</button></div></div><div class="gxc-document-loading" style="background:#fff;color:#333;border-radius:8px;padding:30px;text-align:center">Preparando documento PDF…</div></div>';
    root.appendChild(overlay);
    const close=()=>{if(overlay.dataset.previewUrl)URL.revokeObjectURL(overlay.dataset.previewUrl);overlay.remove();};
    overlay.querySelector('[data-close-preview]').onclick=close;
    overlay.querySelector('[data-preview-edit]')?.addEventListener('click',()=>{close();editGeneratedContract(c.id);});
    overlay.querySelector('[data-sign-send]')?.addEventListener('click',()=>{if(adminSignatureRecord){sendSigningInvitation(c.id,overlay.querySelector('[data-sign-send]'));}else openSignatureDialog(c,overlay);});
    overlay.querySelector('[data-download-final]')?.addEventListener('click',()=>downloadSignedDocument(c.id,overlay.querySelector('[data-download-final]')));
    overlay.addEventListener('click',event=>{if(event.target===overlay)close();});
    const closeOnEscape=event=>{if(event.key==='Escape'&&overlay.isConnected){close();document.removeEventListener('keydown',closeOnEscape);}};
    document.addEventListener('keydown',closeOnEscape);
    try{
      let pdfUrl='';
      if(signedRecord?.storage_path){
        const {data,error}=await client().storage.from('gx-contract-documents').createSignedUrl(signedRecord.storage_path,120);
        if(error)throw error;
        pdfUrl=data?.signedUrl||'';
      }else{
        const {data,error}=await client().functions.invoke('grayxon-sign-preview',{body:{contract_id:c.id}});
        if(error)throw error;
        if(data?.error)throw new Error(data.error);
        if(!data?.pdf_base64)throw new Error('No recibimos el PDF de vista previa.');
        const binary=atob(data.pdf_base64),bytes=new Uint8Array(binary.length);
        for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
        pdfUrl=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
        overlay.dataset.previewUrl=pdfUrl;
      }
      if(!pdfUrl)throw new Error('No se pudo preparar el documento PDF.');
      const frame=document.createElement('iframe');
      frame.title=signedRecord?'Contrato firmado por ambas partes':'Vista previa PDF del contrato';
      frame.src=pdfUrl+(signedRecord?'#toolbar=1&navpanes=0':'#toolbar=1&navpanes=0');
      frame.style.cssText='display:block;width:100%;height:min(82vh,1100px);border:0;background:#fff;border-radius:8px';
      overlay.querySelector('.gxc-document-loading')?.replaceWith(frame);
    }catch(error){
      const message=document.createElement('div');
      message.className='gxc-empty';
      message.textContent='No fue posible generar la vista previa PDF: '+(error.message||'Error desconocido');
      overlay.querySelector('.gxc-document-loading')?.replaceWith(message);
    }
  }
  function openSignatureDialog(c,previewOverlay){
    const modal=document.createElement('div');modal.className='gxc-preview-overlay';modal.style.zIndex='10002';
    modal.innerHTML=`<div class="gxc-panel" style="width:min(100%,600px);margin:auto"><h3 style="margin-top:0">Firma electrónica de Grayxon</h3><p class="gxc-muted">Enviaremos un código de seis dígitos al correo de tu sesión administrativa. Introdúcelo para habilitar el registro de tu firma.</p><div class="gxc-field"><label>Código OTP</label><input data-admin-otp inputmode="numeric" maxlength="6" placeholder="000000"></div><p class="gxc-muted" data-admin-otp-message>Solicitando código de verificación…</p><div data-admin-sign-area style="opacity:.45;pointer-events:none"><p class="gxc-muted">Firma con el dedo o mouse, o carga una imagen PNG/JPG de máximo 2 MB.</p><canvas data-sign-canvas style="width:100%;height:160px;background:#fff;border:1px solid #c8c8c8;border-radius:10px;touch-action:none;display:block"></canvas><div class="gxc-actions" style="justify-content:space-between"><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="gxc-btn" data-clear-sign>Limpiar</button><label class="gxc-btn" style="cursor:pointer">Cargar imagen<input data-sign-file type="file" accept="image/png,image/jpeg" hidden></label></div></div><label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;font-size:12px;color:#cbd0d8"><input type="checkbox" data-admin-accept> Declaro que incorporo esta firma voluntariamente como representante legal de Grayxon Group S.A.S.</label></div><div class="gxc-actions"><button type="button" class="gxc-btn" data-cancel-sign>Cancelar</button><button type="button" class="gxc-btn primary" data-confirm-sign disabled>Verificar código y guardar firma</button></div></div>`;
    document.body.appendChild(modal);
    const canvas=modal.querySelector('[data-sign-canvas]'),ctx=canvas.getContext('2d');let drawing=false,hasInk=false,uploaded=null,method='draw';
    const resize=()=>{const ratio=window.devicePixelRatio||1,rect=canvas.getBoundingClientRect();canvas.width=Math.round(rect.width*ratio);canvas.height=Math.round(rect.height*ratio);ctx.setTransform(ratio,0,0,ratio,0,0);ctx.strokeStyle='#111';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.lineJoin='round';};resize();
    const point=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
    canvas.addEventListener('pointerdown',e=>{drawing=true;hasInk=true;method='draw';uploaded=null;canvas.setPointerCapture(e.pointerId);const p=point(e);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+.1,p.y+.1);ctx.stroke();});
    canvas.addEventListener('pointermove',e=>{if(!drawing)return;const p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();});
    const stop=()=>{drawing=false;};canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
    modal.querySelector('[data-clear-sign]').onclick=()=>{ctx.clearRect(0,0,canvas.width,canvas.height);hasInk=false;uploaded=null;method='draw';};
    modal.querySelector('[data-sign-file]').onchange=e=>{const file=e.target.files?.[0];if(!file)return;if(!['image/png','image/jpeg'].includes(file.type)||file.size>2*1024*1024){alert('Selecciona un PNG o JPG de máximo 2 MB.');e.target.value='';return;}const reader=new FileReader();reader.onload=()=>{uploaded=reader.result;hasInk=true;method='upload';ctx.clearRect(0,0,canvas.width,canvas.height);const img=new Image();img.onload=()=>{const rect=canvas.getBoundingClientRect();const ratio=Math.min(rect.width/img.width,rect.height/img.height);const w=img.width*ratio,h=img.height*ratio;ctx.drawImage(img,(rect.width-w)/2,(rect.height-h)/2,w,h);};img.src=uploaded;};reader.readAsDataURL(file);};
    modal.querySelector('[data-cancel-sign]').onclick=()=>modal.remove();
    const send=async()=>{try{const {data,error}=await client().functions.invoke('grayxon-sign-admin-signature',{body:{action:'send',contract_id:c.id}});if(error)throw error;if(data?.error)throw new Error(data.error);modal.querySelector('[data-admin-otp-message]').textContent=data.message||'Código enviado. Revisa tu correo.';modal.querySelector('[data-admin-sign-area]').style.opacity='1';modal.querySelector('[data-admin-sign-area]').style.pointerEvents='auto';modal.querySelector('[data-confirm-sign]').disabled=false;}catch(error){modal.querySelector('[data-admin-otp-message]').textContent='No fue posible enviar el código: '+(error.message||'');}};
    modal.querySelector('[data-confirm-sign]').onclick=async()=>{const code=modal.querySelector('[data-admin-otp]').value.trim();if(!/^\d{6}$/.test(code))return alert('Introduce el código de seis dígitos.');if(!hasInk)return alert('Agrega tu firma antes de continuar.');if(!modal.querySelector('[data-admin-accept]').checked)return alert('Debes aceptar el registro de tu firma.');const button=modal.querySelector('[data-confirm-sign]');button.disabled=true;button.textContent='Verificando y guardando…';try{const image=await trimSignatureData(uploaded||canvas.toDataURL('image/png'));const {data,error}=await client().functions.invoke('grayxon-sign-admin-signature',{body:{action:'verify',contract_id:c.id,code,method,signature_data:image,acceptance:true}});if(error)throw error;if(data?.error)throw new Error(data.error);modal.remove();previewOverlay.remove();await refresh();alert('Firma de Grayxon verificada y guardada correctamente. Ya puedes enviar el contrato al contratista.');}catch(error){button.disabled=false;button.textContent='Verificar código y guardar firma';alert('No fue posible registrar la firma: '+(error.message||''));}};
    send();
  }
  async function invokeContractSend(id){const {data,error}=await client().functions.invoke('send-contract-email',{body:{contract_id:id}});if(error)throw error;if(data?.error)throw new Error(data.error);return {data};}
  async function sendSignedContract(id,button){if(!confirm('¿Enviar el contrato firmado a '+(contracts.find(x=>x.id===id)?.party_email||'el correo registrado')+'?'))return;button.disabled=true;try{const result=await invokeContractSend(id);await refresh();alert([result.data?.message||'Contrato enviado correctamente.',result.data?.warning].filter(Boolean).join('\\n'));}catch(error){alert('No fue posible enviar el contrato: '+(error.message||'Error desconocido'));}finally{button.disabled=false;}}
  async function sendSigningInvitation(id,button){
    const contract=contracts.find(x=>x.id===id);
    if(!contract?.party_email)return alert('Este contrato no tiene un correo de destinatario.');
    if(!confirm('¿Enviar una invitación segura para revisar y firmar el contrato a '+contract.party_email+'?'))return;
    button.disabled=true;
    try{
      const {data,error}=await client().functions.invoke('grayxon-sign-invite',{body:{contract_id:id}});
      if(error)throw error;
      if(data?.error)throw new Error(data.error);
      await refresh();
      alert(data?.message||'Invitación de firma enviada correctamente.');
    }catch(error){
      let message=error.message||'Error desconocido';
      const response=error.context;
      if(response&&typeof response.clone==='function'){
        try{
          const payload=await response.clone().json();
          if(payload?.error)message=payload.error;
        }catch(_){}
      }
      alert('No fue posible enviar la invitación: '+message);
    }
    finally{button.disabled=false;}
  }
  function trimSignatureData(dataUrl){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{try{const source=document.createElement('canvas');source.width=img.naturalWidth;source.height=img.naturalHeight;const sourceCtx=source.getContext('2d',{willReadFrequently:true});sourceCtx.drawImage(img,0,0);const pixels=sourceCtx.getImageData(0,0,source.width,source.height).data;let minX=source.width,minY=source.height,maxX=-1,maxY=-1;for(let y=0;y<source.height;y++){for(let x=0;x<source.width;x++){const i=(y*source.width+x)*4;if(pixels[i+3]>24&&(pixels[i]<242||pixels[i+1]<242||pixels[i+2]<242)){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}}}if(maxX<0)return resolve(dataUrl);const pad=Math.max(8,Math.round(Math.max(maxX-minX+1,maxY-minY+1)*.06));minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(source.width-1,maxX+pad);maxY=Math.min(source.height-1,maxY+pad);const out=document.createElement('canvas');out.width=maxX-minX+1;out.height=maxY-minY+1;out.getContext('2d').drawImage(source,minX,minY,out.width,out.height,0,0,out.width,out.height);resolve(out.toDataURL('image/png'));}catch(e){reject(e);}};img.onerror=reject;img.src=dataUrl;});}
  function formatContractBody(text,signatureData){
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
        if(v.startsWith('Firma:'))return '<div class="signature-block"><div class="signature-image-slot">'+(arr===left&&signatureData?'<img src="'+signatureData+'" alt="Firma del representante legal">':'')+'</div><div class="signature-line">'+esc(v)+'</div></div>';
        return '<div class="signature-detail">'+esc(v)+'</div>';
      }).join('');
      html+='<table class="signature-table"><tr><td>'+renderSignature(left)+'</td><td>'+renderSignature(right)+'</td></tr></table>';
    }
    return html;
  }
  async function refresh(){try{await load();renderTab()}catch(e){root.innerHTML='<div class="gxc-empty">No fue posible cargar los contratos: '+esc(e.message)+'</div>';}}
  function startSigningStatusRefresh(){
    if(signingStatusTimer)clearInterval(signingStatusTimer);
    signingStatusTimer=setInterval(async()=>{
      if(!root||!root.isConnected)return;
      const preview=root.querySelector('.gxc-preview-overlay[data-contract-id]');
      const previewId=preview?.dataset.contractId||null;
      const previousSigned=signedDocuments.map(d=>d.contract_id).sort().join('|');
      const previousAdmin=adminSignatures.map(d=>d.contract_id).sort().join('|');
      try{
        await load();
        const nextSigned=signedDocuments.map(d=>d.contract_id).sort().join('|');
        const nextAdmin=adminSignatures.map(d=>d.contract_id).sort().join('|');
        if(activeTab==='history'&&(previousSigned!==nextSigned||previousAdmin!==nextAdmin))renderTab();
        if(previewId&&previousSigned!==nextSigned){
          const updatedContract=contracts.find(item=>item.id===previewId);
          if(updatedContract)await showContractPreview(updatedContract);
        }
      }catch(error){console.warn('Grayxon Sign: no fue posible actualizar el estado de firma automáticamente.',error);}
    },12000);
  }
  async function mount(){root=document.getElementById('gxContractsModule');if(!root)return;installStyles();root.innerHTML='<div class="gxc-empty">Cargando módulo de contratos…</div>';try{await load();shell();renderTab()}catch(e){root.innerHTML='<div class="gxc-empty">No fue posible cargar el módulo. Verifica que la migración de contratos esté instalada en Supabase. <br><small>'+esc(e.message)+'</small></div>';}}
  startSigningStatusRefresh();
  window.GXContracts={mount};
})();