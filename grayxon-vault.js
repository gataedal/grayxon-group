(() => {
  "use strict";
  if (window.__GRAYXON_VAULT_LOADED) return;
  window.__GRAYXON_VAULT_LOADED = true;

  const OWNER_UID = "ca2264d6-e7fc-41bc-b757-cbcd9a237dc2";
  const baseCategories = ["Grayxon", "Plataformas", "Finanzas", "Otros"];
  let teams = [];
  let categories = [...baseCategories];
  const client = window.GRAYXON_SUPABASE_CLIENT;
  let pin = "";
  let items = [];
  let editingId = null;
  let root = null;
  let menuSyncVersion = 0;

  const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const notify = (message) => {
    const toast = document.getElementById("toast");
    if (toast) { toast.textContent = message; toast.classList.remove("hidden"); setTimeout(() => toast.classList.add("hidden"), 3200); }
    else window.alert(message);
  };
  async function isOwner() {
    if (!client || window.grayxonDashboardPage !== "admin") return false;
    const { data } = await client.auth.getSession();
    return data?.session?.user?.id === OWNER_UID;
  }
  async function api(action, extra = {}) {
    const { data, error } = await client.functions.invoke("grayxon-vault", { body: { action, pin, ...extra } });
    if (error) {
      let message = error.message || "No fue posible conectar con Grayxon Vault.";
      try { const context = error.context; if (context?.json) { const body = await context.json(); message = body?.error || message; } } catch (_) {}
      throw new Error(message);
    }
    if (data?.error) throw new Error(data.error);
    return data || {};
  }

  function ensureStyles() {
    if (document.getElementById("gx-vault-style")) return;
    const style = document.createElement("style");
    style.id = "gx-vault-style";
    style.textContent = `
      #gxVaultPage{width:100%;min-height:65vh;color:#f3f5f7}
      #gxVaultPanel{width:100%;min-height:65vh;overflow:visible;border:0;border-radius:0;background:transparent;box-shadow:none;color:#f3f5f7}
      .gx-vault-page-intro{padding:20px 23px;border-bottom:1px solid #ffffff15;background:linear-gradient(110deg,#151c22,#101419)}
      .gx-vault-page-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .gx-vault-page-actions strong{font-size:12px;letter-spacing:.15em;color:#dce5eb}
      .gx-vault-back{border:1px solid #39434e;border-radius:10px;background:#ffffff08;color:#e9edf1;padding:9px 12px;font-size:12px;font-weight:700}
      .gx-vault-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:20px 23px;border-bottom:1px solid #ffffff15;background:#11161beF;backdrop-filter:blur(14px)}
      .gx-vault-brand{display:flex;align-items:center;gap:13px;min-width:0}.gx-vault-mark{width:42px;height:42px;display:grid;place-items:center;border:1px solid #63717d;border-radius:13px;background:linear-gradient(145deg,#27333d,#111820);color:#77e0e7;font-size:21px}
      .gx-vault-brand strong{display:block;font-size:15px;letter-spacing:.16em}.gx-vault-brand small{display:block;margin-top:4px;color:#8d9aa7;font-size:10px;letter-spacing:.15em}
      .gx-vault-head-actions{display:flex;align-items:center;gap:8px;flex:0 0 auto}.gx-vault-close{width:38px;height:38px;border:1px solid #39434e;border-radius:11px;background:#ffffff08;color:#e9edf1;font-size:22px}
      .gx-vault-body{padding:22px}
      .gx-vault-lock{width:min(420px,100%);margin:30px auto;padding:25px;border:1px solid #35414b;border-radius:18px;background:linear-gradient(145deg,#1b2229,#10151a)}
      .gx-vault-lock h2{margin:0 0 8px;font-size:22px}.gx-vault-lock p{margin:0 0 17px;color:#98a6b3;font-size:12px;line-height:1.6}
      .gx-vault-field{display:grid;gap:6px;margin:12px 0}.gx-vault-field label{color:#aab5bf;font-size:11px;font-weight:700}.gx-vault-field input,.gx-vault-field select,.gx-vault-field textarea{width:100%;min-width:0;padding:11px 12px;border:1px solid #3a4651;border-radius:10px;background:#090d11;color:#f3f5f7;outline:none;font:inherit;font-size:13px}.gx-vault-field textarea{min-height:82px;resize:vertical}
      .gx-vault-field input:focus,.gx-vault-field select:focus,.gx-vault-field textarea:focus{border-color:#54cbd4;box-shadow:0 0 0 3px #25f4ee14}
      .gx-vault-btn{min-height:39px;padding:9px 13px;border:1px solid #4b5a65;border-radius:10px;background:linear-gradient(145deg,#26313a,#151c22);color:#f3f5f7;font-size:12px;font-weight:750}
      .gx-vault-btn.primary{border-color:#39878b;background:linear-gradient(110deg,#19383c,#18252e);color:#a5f5f5}.gx-vault-btn.danger{border-color:#70404a;background:#28171d;color:#ffb4c0}
      .gx-vault-btn:disabled{opacity:.5;cursor:wait}
      .gx-vault-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px}.gx-vault-toolbar input{flex:1;min-width:180px}
      .gx-vault-toolbar select{width:auto;min-width:150px}
      .gx-vault-toolbar .gx-vault-field{height:39px;min-width:0;padding:9px 12px;border:1px solid #3a4651;border-radius:10px;background:linear-gradient(145deg,#151d24,#0c1116);color:#edf3f6;font:inherit;font-size:12px;outline:none;box-shadow:none}
      .gx-vault-toolbar input.gx-vault-field{flex:1 1 220px}
      .gx-vault-toolbar select.gx-vault-field{flex:0 1 190px;width:190px;cursor:pointer;color-scheme:dark}
      .gx-vault-toolbar .gx-vault-field::placeholder{color:#788793}
      .gx-vault-toolbar .gx-vault-field:focus{border-color:#54cbd4;box-shadow:0 0 0 2px #25f4ee14}
      .gx-vault-toolbar #gxVaultNew{min-height:39px;padding:9px 13px;border:1px solid #39878b;border-radius:10px;background:linear-gradient(110deg,#19383c,#18252e);color:#a5f5f5;font-size:12px;font-weight:750;box-shadow:none;letter-spacing:0}
      .gx-vault-toolbar #gxVaultNew:hover{border-color:#54cbd4;filter:brightness(1.08)}
      .gx-vault-toolbar>.gx-vault-btn{box-sizing:border-box!important;height:40px!important;min-height:40px!important;max-height:40px!important;padding:0 13px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;align-self:center!important;line-height:1!important;vertical-align:middle;white-space:nowrap}
      .gx-vault-toolbar #gxVaultNew{box-sizing:border-box!important;width:auto!important;height:40px!important;min-height:40px!important;max-height:40px!important;margin:0!important;padding:0 13px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;align-self:center!important;line-height:1!important;vertical-align:middle!important}

      .gx-vault-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
      .gx-vault-card{min-width:0;padding:16px;border:1px solid #303c46;border-radius:15px;background:linear-gradient(145deg,#171e24,#10151a)}
      .gx-vault-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.gx-vault-card h3{margin:0;font-size:14px;overflow-wrap:anywhere}.gx-vault-category{color:#76dce4;font-size:10px;font-weight:800;letter-spacing:.09em;text-transform:uppercase}
      .gx-vault-card-meta{margin:10px 0;color:#99a6b2;font-size:11px;overflow-wrap:anywhere}.gx-vault-card-actions{display:flex;gap:7px;flex-wrap:wrap}
      .gx-vault-empty{padding:34px 18px;text-align:center;border:1px dashed #3a4651;border-radius:15px;color:#94a1ad;font-size:12px;line-height:1.6}
      .gx-vault-modal{position:fixed;inset:0;z-index:60000;display:flex;align-items:center;justify-content:center;padding:18px;background:#020609c9;backdrop-filter:blur(9px)}.gx-vault-modal[hidden]{display:none}.gx-vault-form{width:min(680px,100%);max-height:min(90dvh,820px);overflow:auto;padding:20px;border:1px solid #40505b;border-radius:18px;background:linear-gradient(145deg,#1a2229,#0d1217);box-shadow:0 24px 80px #000b}.gx-vault-form h3{margin:0 0 12px;font-size:17px}
      .gx-vault-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 13px}.gx-vault-modal-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:10px}.gx-vault-form .wide{grid-column:1/-1}
      .gx-vault-error{min-height:18px;color:#ff9daa;font-size:11px;margin-top:7px}
      .gx-vault-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));align-items:start;gap:14px}
      .gx-vault-group{min-width:0;overflow:hidden;border:1px solid #303c46;border-radius:14px;background:linear-gradient(145deg,#171e24,#10151a)}
      .gx-vault-group-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 14px;border-bottom:1px solid #ffffff18}
      .gx-vault-group-title{display:flex;align-items:center;gap:10px;min-width:0;color:#83e2e8;font-size:11px;font-weight:850;letter-spacing:.12em;text-transform:uppercase}
      .gx-vault-group-open{flex:1;padding:0;border:0;background:transparent;text-align:left;cursor:pointer}
      .gx-vault-group-open:hover span{color:#b4fbfb}
      .gx-vault-category-card{width:min(760px,100%)}
      .gx-vault-category-entry{padding:14px 0;border-top:1px solid #ffffff18}
      .gx-vault-category-entry>header{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
      .gx-vault-category-entry>header strong{display:inline-block;padding:6px 10px;border:1px solid #347f86;border-radius:8px;background:#16363b;color:#a5f5f5;font-size:13px;font-weight:800}
      .gx-vault-form .gx-vault-modal-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:12px}
      .gx-vault-form .gx-vault-modal-actions{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:flex-end!important;gap:10px!important}
      .gx-vault-form .gx-vault-modal-actions #gxVaultCancel,.gx-vault-form .gx-vault-modal-actions button[type="submit"]{box-sizing:border-box!important;flex:0 0 132px!important;width:132px!important;min-width:132px!important;max-width:132px!important;height:40px!important;min-height:40px!important;max-height:40px!important;margin:0!important;padding:0 14px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;align-self:center!important;line-height:1!important;vertical-align:middle!important}
      @media(max-width:480px){.gx-vault-form .gx-vault-modal-actions .gx-vault-btn{flex:1 1 0;min-width:0}}

      .gx-vault-group-count{color:#8796a2;font-size:10px;letter-spacing:0;font-weight:600}
      .gx-vault-group-entries{display:block}
      .gx-vault-entry{padding:7px 12px}.gx-vault-entry+.gx-vault-entry{border-top:1px solid #ffffff12}
      .gx-vault-entry-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .gx-vault-entry-open{display:flex;flex:1;min-width:0;align-items:center;justify-content:flex-start;padding:5px 0;border:0;background:transparent;text-align:left;cursor:pointer}
      .gx-vault-entry-open strong{display:inline-block;padding:6px 10px;border:1px solid #347f86;border-radius:8px;background:#16363b;color:#a5f5f5;font-size:12px;font-weight:800}
      .gx-vault-icon.danger{color:#ffabb7;border-color:#70404a;background:#28171d}
      .gx-vault-icon.danger:hover{background:#3a1c25;border-color:#a45160}.gx-vault-group-title{padding-right:0}.gx-vault-group-actions{display:flex;align-items:center;gap:7px;flex:0 0 auto}.gx-vault-group-add,.gx-vault-group-copy{width:32px;height:32px;margin:0;display:grid;place-items:center;border:1px solid #4b5a65;border-radius:10px;background:linear-gradient(145deg,#26313a,#151c22);color:#eaf1f4;font-size:16px;font-weight:700;cursor:pointer;transition:border-color .15s,background .15s,color .15s}.gx-vault-group-add:hover,.gx-vault-group-copy:hover{border-color:#54cbd4;background:linear-gradient(145deg,#1b4146,#17262e);color:#a5f5f5}.gx-vault-group[open]{border-color:#45616a;box-shadow:0 10px 28px #0003}

      .gx-vault-entry{padding:13px 15px}.gx-vault-entry+.gx-vault-entry{border-top:1px solid #ffffff18}
.gx-vault-detail-modal{position:fixed;inset:0;z-index:60010;display:flex;align-items:center;justify-content:center;padding:18px;background:#020609cf;backdrop-filter:blur(10px)}.gx-vault-detail-modal[hidden]{display:none}.gx-vault-detail-card{width:min(620px,100%);max-height:90dvh;overflow:auto;padding:22px;border:1px solid #40505b;border-radius:18px;background:linear-gradient(145deg,#1a2229,#0d1217)}.gx-vault-detail-title{display:inline-block;padding:8px 11px;border:1px solid #347f86;border-radius:9px;background:#16363b;color:#a5f5f5;font-size:18px}.gx-vault-detail-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}
      .gx-vault-entry-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.gx-vault-entry-head strong{font-size:13px}
      .gx-vault-inline-actions{display:flex;gap:5px}.gx-vault-icon{width:27px;height:27px;border:1px solid #3a4651;border-radius:8px;background:#ffffff08;color:#dce5eb;font-size:14px;cursor:pointer}
      .gx-vault-line{display:grid;grid-template-columns:110px minmax(0,1fr) auto;align-items:center;gap:9px;padding:6px 0;font-size:12px}
      .gx-vault-line label{color:#8f9eaa}.gx-vault-line .value{min-width:0;color:#e6ebef;overflow-wrap:anywhere;white-space:pre-wrap}.gx-vault-line a{color:#9be9ed;text-decoration:none}
      @media(max-width:600px){.gx-vault-line{grid-template-columns:1fr auto;gap:3px 8px}.gx-vault-line label{grid-column:1/-1}.gx-vault-line .value{grid-column:1}}
      @media(max-width:680px){.gx-vault-modal{padding:10px}.gx-vault-form{max-height:94dvh;padding:15px}#gxVaultPanel{border-radius:16px}.gx-vault-page-intro{padding:15px}.gx-vault-head{padding:15px}.gx-vault-body{padding:14px}.gx-vault-grid{grid-template-columns:1fr}.gx-vault-form-grid{grid-template-columns:1fr}.gx-vault-form .wide{grid-column:auto}.gx-vault-toolbar{align-items:stretch}.gx-vault-toolbar>*{width:100%!important}.gx-vault-lock{margin:15px auto;padding:19px}}
    `;
    document.head.appendChild(style);
  }

  function ensureModal() {
    if (root) return root;
    ensureStyles();
    root = document.getElementById("gxVaultPage");
    if (!root) throw new Error("No se encontró la sección Grayxon Vault del portal.");
    if (!root.querySelector("#gxVaultPanel")) {
      root.innerHTML = '<section id="gxVaultPanel" aria-label="Accesos - Área privada"><header class="gx-vault-head"><div class="gx-vault-brand"><span class="gx-vault-mark" aria-hidden="true">▣</span><div><strong>GRAYXON VAULT</strong><small>ÁREA PRIVADA · ACCESOS PROTEGIDOS</small></div></div><div class="gx-vault-head-actions"><button class="gx-vault-close" id="gxVaultClose" type="button" aria-label="Volver al panel">×</button></div></header><div class="gx-vault-body" id="gxVaultBody"></div></section>';
      root.querySelector("#gxVaultClose").addEventListener("click", () => closeVault());
    }
    return root;
  }
  function closeVault(returnToDashboard = true) {
    if (!root) return;
    const wasOpen = !root.classList.contains("hidden");
    root.classList.add("hidden");
    pin = ""; items = []; editingId = null;
    root.querySelector("#gxVaultBody").replaceChildren();
    if (wasOpen && returnToDashboard) {
      if (typeof window.grayxonNavigateToDashboard === "function") window.grayxonNavigateToDashboard();
      else document.querySelectorAll("main.wrap > .page").forEach(page => page.classList.toggle("hidden", page.id !== "admin"));
    }
  }
  function showLock(setup = false, message = "") {
    const body = root.querySelector("#gxVaultBody");
    body.innerHTML = `<div class="gx-vault-lock"><h2>${setup ? "Configura tu PIN privado" : "Desbloquear Grayxon Vault"}</h2><p>${setup ? "Crea un PIN de 6 a 12 dígitos. Se guardará únicamente su hash seguro; no se almacena en el navegador." : "Esta segunda verificación protege tus accesos incluso cuando tu sesión del portal ya está abierta."}</p>
      <form id="gxVaultPinForm"><div class="gx-vault-field"><label for="gxVaultPin">PIN de seguridad</label><input id="gxVaultPin" type="password" inputmode="numeric" autocomplete="off" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></div>
      ${setup ? '<div class="gx-vault-field"><label for="gxVaultPinConfirm">Confirmar PIN</label><input id="gxVaultPinConfirm" type="password" inputmode="numeric" autocomplete="off" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></div>' : ""}
      <div class="gx-vault-error" id="gxVaultLockError">${escapeHtml(message)}</div><button class="gx-vault-btn primary" type="submit" style="width:100%;margin-top:8px">${setup ? "Crear PIN y entrar" : "Desbloquear"}</button></form></div>`;
    body.querySelector("#gxVaultPin").focus();
    body.querySelector("#gxVaultPinForm").addEventListener("submit", async e => {
      e.preventDefault();
      const entered = body.querySelector("#gxVaultPin").value;
      const error = body.querySelector("#gxVaultLockError");
      if (setup && entered !== body.querySelector("#gxVaultPinConfirm").value) { error.textContent = "Los PIN no coinciden."; return; }
      if (!/^\d{6,12}$/.test(entered)) { error.textContent = "Usa entre 6 y 12 dígitos."; return; }
      const button = e.submitter; button.disabled = true; error.textContent = "";
      try {
        pin = entered;
        if (setup) await api("setup");
        await loadItems();
      } catch (err) {
        pin = "";
        error.textContent = err.message || "No fue posible desbloquear.";
        button.disabled = false;
      }
    });
  }
  async function loadItems() {
    const results = await Promise.all([api("list"), api("team_list")]);
    items = Array.isArray(results[0].items) ? results[0].items : [];
    teams = Array.isArray(results[1].teams) ? results[1].teams : [];
    categories = [...baseCategories, ...teams.map(team => team.name)];
    renderVault();
  }
  async function manageTeams() {
    const choice = prompt("Equipos del Vault:\n1. Crear equipo\n2. Renombrar equipo\n3. Eliminar equipo\n\nEscribe 1, 2 o 3:");
    if (!choice) return;
    try {
      if (choice === "1") { const name = prompt("Nombre del nuevo equipo:"); if (!name) return; await api("team_create", { name }); }
      else if (choice === "2" || choice === "3") {
        if (!teams.length) { notify("Todavía no hay equipos creados."); return; }
        const listing = teams.map((t,i) => (i+1)+". "+t.name).join("\n");
        const index = Number(prompt("Selecciona el número del equipo:\n"+listing))-1;
        const team = teams[index]; if (!team) return;
        if (choice === "2") { const name = prompt("Nuevo nombre del equipo:", team.name); if (!name || name.trim() === team.name) return; await api("team_rename", { id: team.id, old_name: team.name, name: name.trim() }); }
        else { if (!confirm("¿Eliminar el equipo "+team.name+"?")) return; await api("team_delete", { id: team.id }); }
      } else return;
      await loadItems(); notify("Equipos actualizados.");
    } catch (err) { notify(err.message || "No fue posible administrar los equipos."); }
  }
  function showCategoryDetail(category) {
    const entries = items.filter(item => (item.category === "Managers" ? "Otros" : item.category) === category);
    if (!entries.length) return;
    const body = root.querySelector("#gxVaultBody");
    let modal = body.querySelector("#gxVaultCategoryModal");
    if (!modal) {
      body.insertAdjacentHTML("beforeend", '<div class="gx-vault-detail-modal" id="gxVaultCategoryModal" hidden><section class="gx-vault-detail-card gx-vault-category-card" role="dialog" aria-modal="true" aria-labelledby="gxVaultCategoryTitle"><div id="gxVaultCategoryContent"></div></section></div>');
      modal = body.querySelector("#gxVaultCategoryModal");
      modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });
    }
    const content = modal.querySelector("#gxVaultCategoryContent");
    const copy = value => '<button class="gx-vault-icon" type="button" data-category-copy="' + escapeHtml(value || "") + '" title="Copiar" aria-label="Copiar">⧉</button>';
    content.innerHTML = '<div class="gx-vault-category" id="gxVaultCategoryTitle">' + escapeHtml(category) + '</div>' +
      entries.map((item,index) => {
        const id = escapeHtml(item.id);
        return '<section class="gx-vault-category-entry"><header><strong>' + escapeHtml(item.title || "Acceso") + '</strong><div class="gx-vault-inline-actions"><button class="gx-vault-icon" type="button" data-category-edit="' + id + '" title="Editar" aria-label="Editar">✎</button><button class="gx-vault-icon danger" type="button" data-category-delete="' + id + '" title="Eliminar" aria-label="Eliminar">⌫</button></div></header>' +
          '<div class="gx-vault-line"><label>Usuario</label><span class="value">' + escapeHtml(item.username || "No registrado") + '</span>' + copy(item.username) + '</div>' +
          '<div class="gx-vault-line"><label>Contraseña</label><span class="value"><input type="password" readonly data-category-secret="' + id + '" value="' + escapeHtml(item.secret || "") + '" style="width:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit"></span><span class="gx-vault-inline-actions"><button class="gx-vault-icon" type="button" data-category-reveal="' + id + '" title="Mostrar u ocultar">◉</button>' + copy(item.secret) + '</span></div>' +
          '<div class="gx-vault-line"><label>Enlace</label><span class="value">' + (item.website ? '<a href="' + escapeHtml(item.website) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.website) + '</a>' : "No registrado") + '</span>' + copy(item.website) + '</div>' +
          '<div class="gx-vault-line"><label>Notas</label><span class="value">' + escapeHtml(item.notes || "Sin notas") + '</span>' + copy(item.notes) + '</div></section>';
      }).join("") + '<div class="gx-vault-detail-actions"><button class="gx-vault-btn" type="button" id="gxVaultCategoryClose">Cerrar</button></div>';
    modal.hidden = false;
    content.querySelector("#gxVaultCategoryClose").addEventListener("click", () => { modal.hidden = true; });
    content.querySelectorAll("[data-category-copy]").forEach(btn => btn.addEventListener("click", async () => { try { await navigator.clipboard.writeText(btn.dataset.categoryCopy || ""); notify("Copiado."); } catch (_) { notify("No se pudo copiar."); } }));
    content.querySelectorAll("[data-category-reveal]").forEach(btn => btn.addEventListener("click", () => { const input = content.querySelector('[data-category-secret="' + btn.dataset.categoryReveal + '"]'); if (input) input.type = input.type === "password" ? "text" : "password"; }));
    content.querySelectorAll("[data-category-edit]").forEach(btn => btn.addEventListener("click", () => { const item = entries.find(x => x.id === btn.dataset.categoryEdit); modal.hidden = true; showEditor(item); }));
    content.querySelectorAll("[data-category-delete]").forEach(btn => btn.addEventListener("click", async () => {
      const item = entries.find(x => x.id === btn.dataset.categoryDelete);
      if (!item || !confirm('¿Eliminar el acceso "' + item.title + '"? Esta acción no se puede deshacer.')) return;
      btn.disabled = true;
      try { await api("delete", { id: item.id }); await loadItems(); notify("Acceso eliminado."); const remaining = items.filter(x => (x.category === "Managers" ? "Otros" : x.category) === category); if (remaining.length) showCategoryDetail(category); else modal.hidden = true; }
      catch (err) { btn.disabled = false; notify(err.message || "No se pudo eliminar el acceso."); }
    }));
  }

  function showItemDetail(item) {
    if (!item) return;
    const body = root.querySelector("#gxVaultBody");
    let modal = body.querySelector("#gxVaultDetailModal");
    if (!modal) {
      body.insertAdjacentHTML("beforeend", '<div class="gx-vault-detail-modal" id="gxVaultDetailModal" hidden><section class="gx-vault-detail-card" role="dialog" aria-modal="true"><div id="gxVaultDetailContent"></div></section></div>');
      modal = body.querySelector("#gxVaultDetailModal");
      modal.addEventListener("click", e => { if (e.target === modal) modal.hidden = true; });
    }
    const content = modal.querySelector("#gxVaultDetailContent");
    const copy = value => '<button class="gx-vault-icon" type="button" data-detail-copy="' + escapeHtml(value || "") + '" title="Copiar">⧉</button>';
    content.innerHTML = '<div class="gx-vault-category">' + escapeHtml(item.category) + '</div><h2 class="gx-vault-detail-title">' + escapeHtml(item.title) + '</h2>' +
      '<div class="gx-vault-line"><label>Usuario</label><span class="value">' + escapeHtml(item.username || "No registrado") + '</span>' + copy(item.username) + '</div>' +
      '<div class="gx-vault-line"><label>Contraseña</label><span class="value"><input id="gxVaultDetailSecret" type="password" readonly value="' + escapeHtml(item.secret || "") + '" style="width:100%;padding:0;border:0;background:transparent;color:inherit;font:inherit"></span><span><button class="gx-vault-icon" id="gxVaultRevealSecret" type="button">◉</button>' + copy(item.secret) + '</span></div>' +
      '<div class="gx-vault-line"><label>Enlace</label><span class="value">' + (item.website ? '<a href="' + escapeHtml(item.website) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.website) + '</a>' : "No registrado") + '</span>' + copy(item.website) + '</div>' +
      '<div class="gx-vault-line"><label>Notas</label><span class="value">' + escapeHtml(item.notes || "Sin notas") + '</span>' + copy(item.notes) + '</div>' +
      '<div class="gx-vault-detail-actions"><button class="gx-vault-btn danger" id="gxVaultDetailDelete" type="button">Eliminar</button><button class="gx-vault-btn" id="gxVaultDetailClose" type="button">Cerrar</button><button class="gx-vault-btn primary" id="gxVaultDetailEdit" type="button">Editar acceso</button></div>';
    modal.hidden = false;
    content.querySelector("#gxVaultDetailClose").addEventListener("click", () => { modal.hidden = true; });
    content.querySelector("#gxVaultDetailDelete").addEventListener("click", async () => {
      if (!confirm('¿Eliminar el acceso "' + item.title + '"? Esta acción no se puede deshacer.')) return;
      const button = content.querySelector("#gxVaultDetailDelete");
      button.disabled = true;
      try { await api("delete", { id: item.id }); modal.hidden = true; await loadItems(); notify("Acceso eliminado."); }
      catch (err) { button.disabled = false; notify(err.message || "No se pudo eliminar el acceso."); }
    });
    content.querySelector("#gxVaultDetailEdit").addEventListener("click", () => { modal.hidden = true; showEditor(item); });
    content.querySelector("#gxVaultRevealSecret").addEventListener("click", () => { const input = content.querySelector("#gxVaultDetailSecret"); input.type = input.type === "password" ? "text" : "password"; });
    content.querySelectorAll("[data-detail-copy]").forEach(btn => btn.addEventListener("click", async () => { try { await navigator.clipboard.writeText(btn.dataset.detailCopy || ""); notify("Copiado."); } catch (_) { notify("No se pudo copiar."); } }));
  }
  function renderAccessGroup(category, entries) {
    return '<section class="gx-vault-group"><header class="gx-vault-group-head"><button class="gx-vault-group-title gx-vault-group-open" type="button" data-open-category="' + escapeHtml(category) + '"><span>' + escapeHtml(category) + '</span><small class="gx-vault-group-count">' + entries.length + (entries.length === 1 ? " acceso" : " accesos") + '</small></button><div class="gx-vault-group-actions"><button class="gx-vault-group-copy" type="button" data-copy-category="' + escapeHtml(category) + '" title="Copiar todos los accesos de ' + escapeHtml(category) + '" aria-label="Copiar todos los accesos de ' + escapeHtml(category) + '">⧉</button><button class="gx-vault-group-add" type="button" data-add-to-category="' + escapeHtml(category) + '" title="Agregar acceso a ' + escapeHtml(category) + '" aria-label="Agregar acceso a ' + escapeHtml(category) + '">＋</button></div></header></section>';
  }

  async function copyCategoryItems(category, button) {
    const categoryItems = items.filter(item => (item.category === "Managers" ? "Otros" : item.category) === category);
    if (!categoryItems.length) { notify("Esta categoría no tiene accesos para copiar."); return; }
    const text = categoryItems.map((item, index) => [
      (index + 1) + ". " + (item.title || "Acceso sin nombre"),
      "Categoría: " + category,
      "Usuario: " + (item.username || "No registrado"),
      "Contraseña: " + (item.secret || "No registrada"),
      "Enlace: " + (item.website || "No registrado"),
      "Notas: " + (item.notes || "Sin notas")
    ].join("\n")).join("\n\n------------------------------\n\n");
    if (button) button.disabled = true;
    try {
      await navigator.clipboard.writeText(text);
      notify("Accesos de " + category + " copiados al portapapeles.");
    } catch (_) {
      notify("No se pudo copiar. Verifica los permisos del portapapeles del navegador.");
    } finally {
      if (button) button.disabled = false;
    }
  }

  function renderVault() {
    const body = root.querySelector("#gxVaultBody");
    const category = body.querySelector("#gxVaultCategoryFilter")?.value || "";
    const query = (body.querySelector("#gxVaultSearch")?.value || "").toLowerCase();
    const displayCategory = item => item.category === "Managers" ? "Otros" : item.category;
    const filtered = items.filter(item => (!category || displayCategory(item) === category) &&
      [item.title,item.username,displayCategory(item),item.website].join(" ").toLowerCase().includes(query));
    body.innerHTML = `<div class="gx-vault-toolbar"><input class="gx-vault-field" id="gxVaultSearch" placeholder="Buscar acceso…" value="${escapeHtml(query)}"><select class="gx-vault-field" id="gxVaultCategoryFilter"><option value="">Todas las categorías</option>${categories.map(c=>`<option value="${c}" ${c===category?"selected":""}>${c}</option>`).join("")}</select><button class="gx-vault-btn primary" id="gxVaultNew" type="button">＋ Agregar acceso</button><button class="gx-vault-btn" id="gxVaultChangePin" type="button">Cambiar PIN</button><button class="gx-vault-btn" id="gxVaultLock" type="button">Bloquear</button></div>
      <div class="gx-vault-groups" id="gxVaultGrid">${categories.map(name => { const entries = filtered.filter(item => displayCategory(item) === name); return entries.length ? renderAccessGroup(name, entries) : ""; }).join("") || '<div class="gx-vault-empty">No hay accesos que coincidan. Agrega el primero para comenzar.</div>'}</div>
      <div class="gx-vault-modal" id="gxVaultModal" hidden><form class="gx-vault-form" id="gxVaultForm"><h3 id="gxVaultFormTitle">Nuevo acceso</h3><div class="gx-vault-form-grid">
        <div class="gx-vault-field"><label for="gxVaultItemCategory">Categoría</label><select id="gxVaultItemCategory" required>${categories.map(c=>`<option value="${c}">${c}</option>`).join("")}</select></div>
        <div class="gx-vault-field"><label for="gxVaultItemTitle">Nombre del acceso</label><input id="gxVaultItemTitle" maxlength="120" required placeholder="Ej. TikTok Backstage"></div>
        <div class="gx-vault-field"><label for="gxVaultItemUsername">Usuario / correo</label><input id="gxVaultItemUsername" maxlength="240" autocomplete="off"></div>
        <div class="gx-vault-field"><label for="gxVaultItemSecret">Contraseña / clave</label><input id="gxVaultItemSecret" type="password" maxlength="4000" autocomplete="new-password"></div>
        <div class="gx-vault-field wide"><label for="gxVaultItemWebsite">Enlace</label><input id="gxVaultItemWebsite" maxlength="500" placeholder="https://…"></div>
        <div class="gx-vault-field wide"><label for="gxVaultItemNotes">Notas</label><textarea id="gxVaultItemNotes" maxlength="3000"></textarea></div>
      </div><div class="gx-vault-error" id="gxVaultFormError"></div><div class="gx-vault-modal-actions"><button class="gx-vault-btn" id="gxVaultCancel" type="button">Cancelar</button><button class="gx-vault-btn primary" type="submit">Guardar acceso</button></div></form></div>`;
    body.querySelector("#gxVaultSearch").addEventListener("input", e => {
      const start = e.currentTarget.selectionStart;
      const end = e.currentTarget.selectionEnd;
      renderVault();
      const nextSearch = body.querySelector("#gxVaultSearch");
      nextSearch.focus();
      if (start !== null && end !== null) nextSearch.setSelectionRange(start, end);
    });
    body.querySelector("#gxVaultCategoryFilter").addEventListener("change", () => renderVault());
    body.querySelector("#gxVaultNew").addEventListener("click", () => showEditor(null));
    body.querySelectorAll("[data-add-to-category]").forEach(btn => btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); showEditor(null, btn.dataset.addToCategory); }));
    body.querySelectorAll("[data-copy-category]").forEach(btn => btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); copyCategoryItems(btn.dataset.copyCategory, btn); }));
    body.querySelectorAll("[data-open-category]").forEach(btn => btn.addEventListener("click", () => showCategoryDetail(btn.dataset.openCategory)));

    body.querySelector("#gxVaultChangePin").addEventListener("click", showChangePin);
    body.querySelector("#gxVaultLock").addEventListener("click", () => { pin = ""; showLock(false, "Sesión bloqueada. Ingresa tu PIN para continuar."); });
    body.querySelector("#gxVaultForm").addEventListener("submit", saveItem);
    body.querySelector("#gxVaultCancel").addEventListener("click", () => { editingId = null; renderVault(); });
    body.querySelector("#gxVaultModal").addEventListener("click", e => { if (e.target.id === "gxVaultModal") { editingId = null; renderVault(); } });
    body.querySelectorAll("[data-edit-item]").forEach(btn => btn.addEventListener("click", () => showEditor(items.find(i => i.id === btn.dataset.editItem))));
    body.querySelectorAll("[data-copy-value]").forEach(btn => btn.addEventListener("click", async () => { try { await navigator.clipboard.writeText(btn.dataset.copyValue || ""); notify("Copiado."); } catch (_) { notify("No se pudo copiar."); } }));
    body.querySelectorAll("[data-toggle-secret]").forEach(btn => btn.addEventListener("click", () => { const field=body.querySelector('[data-secret-field="' + btn.dataset.toggleSecret + '"]'); if(field) field.type=field.type==="password"?"text":"password"; }));
    
    body.querySelectorAll("[data-delete-item]").forEach(btn => btn.addEventListener("click", async () => {
      const item = items.find(i => i.id === btn.dataset.deleteItem);
      if (!item || !confirm(`¿Eliminar el acceso “${item.title}”? Esta acción no se puede deshacer.`)) return;
      btn.disabled = true;
      try { await api("delete", { id: item.id }); await loadItems(); notify("Acceso eliminado."); }
      catch (err) { btn.disabled = false; notify(err.message); }
    }));
    if (editingId) showEditor(items.find(i => i.id === editingId));
  }
  function showEditor(item, presetCategory = "") {
    editingId = item?.id || null;
    const modal = root.querySelector("#gxVaultModal");
    const form = root.querySelector("#gxVaultForm");
    modal.hidden = false;
    form.querySelector("#gxVaultFormTitle").textContent = item ? "Editar acceso" : "Nuevo acceso";
    form.querySelector("#gxVaultItemCategory").value = item?.category === "Managers" ? "Otros" : (item?.category || presetCategory || "Grayxon");
    form.querySelector("#gxVaultItemTitle").value = item?.title || "";
    form.querySelector("#gxVaultItemUsername").value = item?.username || "";
    form.querySelector("#gxVaultItemSecret").value = item?.secret || "";
    form.querySelector("#gxVaultItemWebsite").value = item?.website || "";
    form.querySelector("#gxVaultItemNotes").value = item?.notes || "";
    form.querySelector("#gxVaultItemTitle").focus();
  }
  function showChangePin() {
    const body = root.querySelector("#gxVaultBody");
    body.innerHTML = `<div class="gx-vault-lock"><h2>Cambiar PIN privado</h2><p>Confirma tu PIN actual y establece uno nuevo de 6 a 12 dígitos.</p>
      <form id="gxVaultChangePinForm">
        <div class="gx-vault-field"><label for="gxVaultCurrentPin">PIN actual</label><input id="gxVaultCurrentPin" type="password" inputmode="numeric" autocomplete="current-password" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></div>
        <div class="gx-vault-field"><label for="gxVaultNewPin">Nuevo PIN</label><input id="gxVaultNewPin" type="password" inputmode="numeric" autocomplete="new-password" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></div>
        <div class="gx-vault-field"><label for="gxVaultNewPinConfirm">Confirmar nuevo PIN</label><input id="gxVaultNewPinConfirm" type="password" inputmode="numeric" autocomplete="new-password" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></div>
        <div class="gx-vault-error" id="gxVaultChangePinError"></div>
        <div class="gx-vault-card-actions"><button class="gx-vault-btn primary" type="submit">Guardar nuevo PIN</button><button class="gx-vault-btn" id="gxVaultChangePinCancel" type="button">Cancelar</button></div>
      </form></div>`;
    body.querySelector("#gxVaultChangePinCancel").addEventListener("click", loadItems);
    body.querySelector("#gxVaultCurrentPin").focus();
    body.querySelector("#gxVaultChangePinForm").addEventListener("submit", async e => {
      e.preventDefault();
      const current = body.querySelector("#gxVaultCurrentPin").value;
      const next = body.querySelector("#gxVaultNewPin").value;
      const confirmNext = body.querySelector("#gxVaultNewPinConfirm").value;
      const error = body.querySelector("#gxVaultChangePinError");
      const button = e.submitter;
      if (!/^\d{6,12}$/.test(next)) { error.textContent = "El nuevo PIN debe tener entre 6 y 12 dígitos."; return; }
      if (next !== confirmNext) { error.textContent = "Los nuevos PIN no coinciden."; return; }
      if (current === next) { error.textContent = "El nuevo PIN debe ser diferente al actual."; return; }
      button.disabled = true;
      try {
        await api("change_pin", { pin: current, new_pin: next });
        pin = next;
        await loadItems();
        notify("PIN actualizado correctamente.");
      } catch (err) {
        error.textContent = err.message || "No fue posible cambiar el PIN.";
        button.disabled = false;
      }
    });
  }

  async function saveItem(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const error = form.querySelector("#gxVaultFormError");
    const button = form.querySelector('[type="submit"]');
    button.disabled = true; error.textContent = "";
    const item = {
      category: form.querySelector("#gxVaultItemCategory").value,
      title: form.querySelector("#gxVaultItemTitle").value,
      username: form.querySelector("#gxVaultItemUsername").value,
      secret: form.querySelector("#gxVaultItemSecret").value,
      website: form.querySelector("#gxVaultItemWebsite").value,
      notes: form.querySelector("#gxVaultItemNotes").value,
    };
    try {
      await api("save", { id: editingId, item });
      editingId = null;
      await loadItems();
      notify("Acceso guardado de forma cifrada.");
    } catch (err) { error.textContent = err.message; button.disabled = false; }
  }
  async function openVault() {
    if (!(await isOwner())) { notify("Esta cuenta no está autorizada para Grayxon Vault."); return; }
    const page = ensureModal();
    document.querySelectorAll("main.wrap > .page").forEach(section => { if (section !== page) section.classList.add("hidden"); });
    page.classList.remove("hidden");
    page.hidden = false;
    page.removeAttribute("aria-hidden");
    page.style.removeProperty("display");
    window.scrollTo({ top: 0, behavior: "instant" });
    pin = "";
    const body = root.querySelector("#gxVaultBody");
    body.innerHTML = '<div class="gx-vault-lock"><h2>Verificando acceso…</h2><p>Comprobando la protección del Vault.</p></div>';
    try {
      const status = await api("status");
      showLock(!status.initialized);
    } catch (err) { showLock(false, err.message); }
  }

  async function syncMenu() {
    const version = ++menuSyncVersion;
    const itemsNode = document.getElementById("gxInternalMenuItems");
    if (!itemsNode) return;
    const allowed = await isOwner();
    if (version !== menuSyncVersion) return;
    const existing = itemsNode.querySelector('[data-gx-menu-key="vault"]');
    if (!allowed) {
      existing?.remove();
      if (root && !root.classList.contains("hidden")) closeVault();
      return;
    }
    if (existing) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gx-internal-menu-item";
    button.dataset.gxMenuKind = "utility";
    button.dataset.gxMenuKey = "vault";
    button.innerHTML = '<span class="gx-internal-menu-item-icon">▣</span><span class="gx-internal-menu-item-label">Grayxon Vault</span><span class="gx-internal-menu-item-arrow">›</span>';
    const logout = itemsNode.querySelector('[data-gx-menu-key="logout"]');
    itemsNode.insertBefore(button, logout || null);
  }

  window.grayxonOpenVault = openVault;
  window.grayxonSyncVaultMenu = () => syncMenu().catch(() => {});
  async function init() {
    if (!client) return;
    client.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.id !== OWNER_UID) closeVault(false);
      syncMenu().catch(() => {});
    });
    const roleObserver = new MutationObserver(() => syncMenu().catch(() => {}));
    roleObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    await syncMenu();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
