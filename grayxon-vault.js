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
  let menuObserver = null;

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
      #gxVaultOverlay{display:none;width:100%;min-height:65vh;color:#f3f5f7}
      #gxVaultOverlay.is-open{display:block}
      #gxVaultPanel{width:100%;min-height:65vh;overflow:visible;border:1px solid #39434e;border-radius:22px;background:radial-gradient(ellipse at 90% 0,#20313b55,transparent 35%),linear-gradient(145deg,#171c22,#0a0d11 72%);box-shadow:0 18px 55px #0005;color:#f3f5f7}
      .gx-vault-page-intro{padding:20px 23px;border-bottom:1px solid #ffffff15;background:linear-gradient(110deg,#151c22,#101419)}
      .gx-vault-page-actions{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
      .gx-vault-page-actions strong{font-size:12px;letter-spacing:.15em;color:#dce5eb}
      .gx-vault-back{border:1px solid #39434e;border-radius:10px;background:#ffffff08;color:#e9edf1;padding:9px 12px;font-size:12px;font-weight:700}
      .gx-vault-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:20px 23px;border-bottom:1px solid #ffffff15;background:#11161beF;backdrop-filter:blur(14px)}
      .gx-vault-brand{display:flex;align-items:center;gap:13px;min-width:0}.gx-vault-mark{width:42px;height:42px;display:grid;place-items:center;border:1px solid #63717d;border-radius:13px;background:linear-gradient(145deg,#27333d,#111820);color:#77e0e7;font-size:21px}
      .gx-vault-brand strong{display:block;font-size:15px;letter-spacing:.16em}.gx-vault-brand small{display:block;margin-top:4px;color:#8d9aa7;font-size:10px;letter-spacing:.15em}
      .gx-vault-close{width:38px;height:38px;border:1px solid #39434e;border-radius:11px;background:#ffffff08;color:#e9edf1;font-size:22px}
      .gx-vault-body{padding:22px}.gx-vault-intro{margin:0 0 18px;color:#aab5bf;font-size:12px;line-height:1.6}
      .gx-vault-lock{width:min(420px,100%);margin:30px auto;padding:25px;border:1px solid #35414b;border-radius:18px;background:linear-gradient(145deg,#1b2229,#10151a)}
      .gx-vault-lock h2{margin:0 0 8px;font-size:22px}.gx-vault-lock p{margin:0 0 17px;color:#98a6b3;font-size:12px;line-height:1.6}
      .gx-vault-field{display:grid;gap:6px;margin:12px 0}.gx-vault-field label{color:#aab5bf;font-size:11px;font-weight:700}.gx-vault-field input,.gx-vault-field select,.gx-vault-field textarea{width:100%;min-width:0;padding:11px 12px;border:1px solid #3a4651;border-radius:10px;background:#090d11;color:#f3f5f7;outline:none;font:inherit;font-size:13px}.gx-vault-field textarea{min-height:82px;resize:vertical}
      .gx-vault-field input:focus,.gx-vault-field select:focus,.gx-vault-field textarea:focus{border-color:#54cbd4;box-shadow:0 0 0 3px #25f4ee14}
      .gx-vault-btn{min-height:39px;padding:9px 13px;border:1px solid #4b5a65;border-radius:10px;background:linear-gradient(145deg,#26313a,#151c22);color:#f3f5f7;font-size:12px;font-weight:750}
      .gx-vault-btn.primary{border-color:#39878b;background:linear-gradient(110deg,#19383c,#18252e);color:#a5f5f5}.gx-vault-btn.danger{border-color:#70404a;background:#28171d;color:#ffb4c0}
      .gx-vault-btn:disabled{opacity:.5;cursor:wait}
      .gx-vault-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:16px}.gx-vault-toolbar input{flex:1;min-width:180px}
      .gx-vault-toolbar select{width:auto;min-width:150px}
      .gx-vault-toolbar input.gx-vault-field,.gx-vault-toolbar select.gx-vault-field{height:42px;min-width:0;padding:0 14px;border:1px solid #3a4651;border-radius:11px;background:linear-gradient(145deg,#151d24,#0c1116);color:#edf3f6;font:inherit;font-size:12px;outline:none;box-shadow:inset 0 1px 0 #ffffff08;transition:border-color .15s,box-shadow .15s}
      .gx-vault-toolbar input.gx-vault-field{flex:1 1 230px}
      .gx-vault-toolbar select.gx-vault-field{flex:0 1 205px;width:205px;padding-right:34px;cursor:pointer;color-scheme:dark}
      .gx-vault-toolbar input.gx-vault-field::placeholder{color:#788793}
      .gx-vault-toolbar input.gx-vault-field:focus,.gx-vault-toolbar select.gx-vault-field:focus{border-color:#54cbd4;box-shadow:0 0 0 3px #25f4ee14}
      .gx-vault-toolbar #gxVaultNew{height:42px;padding:0 17px;border:1px solid #3e9298;border-radius:11px;background:linear-gradient(110deg,#1b454a,#1a3039);color:#b8fbfb;font-size:12px;font-weight:800;letter-spacing:.01em;box-shadow:0 5px 15px #0002;transition:transform .15s,border-color .15s,filter .15s}
      .gx-vault-toolbar #gxVaultNew:hover{border-color:#63dce2;filter:brightness(1.12);transform:translateY(-1px)}
      .gx-vault-toolbar #gxVaultNew:active{transform:translateY(0)}

      .gx-vault-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
      .gx-vault-card{min-width:0;padding:16px;border:1px solid #303c46;border-radius:15px;background:linear-gradient(145deg,#171e24,#10151a)}
      .gx-vault-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}.gx-vault-card h3{margin:0;font-size:14px;overflow-wrap:anywhere}.gx-vault-category{color:#76dce4;font-size:10px;font-weight:800;letter-spacing:.09em;text-transform:uppercase}
      .gx-vault-card-meta{margin:10px 0;color:#99a6b2;font-size:11px;overflow-wrap:anywhere}.gx-vault-card-actions{display:flex;gap:7px;flex-wrap:wrap}
      .gx-vault-empty{padding:34px 18px;text-align:center;border:1px dashed #3a4651;border-radius:15px;color:#94a1ad;font-size:12px;line-height:1.6}
      .gx-vault-modal{position:fixed;inset:0;z-index:60000;display:flex;align-items:center;justify-content:center;padding:18px;background:#020609c9;backdrop-filter:blur(9px)}.gx-vault-modal[hidden]{display:none}.gx-vault-form{width:min(680px,100%);max-height:min(90dvh,820px);overflow:auto;padding:20px;border:1px solid #40505b;border-radius:18px;background:linear-gradient(145deg,#1a2229,#0d1217);box-shadow:0 24px 80px #000b}.gx-vault-form h3{margin:0 0 12px;font-size:17px}
      .gx-vault-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 13px}.gx-vault-modal-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:10px}.gx-vault-form .wide{grid-column:1/-1}
      .gx-vault-error{min-height:18px;color:#ff9daa;font-size:11px;margin-top:7px}
      .gx-vault-groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,330px),1fr));align-items:start;gap:14px}
      .gx-vault-group{min-width:0;overflow:hidden;border:1px solid #303c46;border-radius:14px;background:linear-gradient(145deg,#171e24,#10151a);transition:border-color .18s,box-shadow .18s}.gx-vault-group{position:relative}.gx-vault-group-title{padding-right:58px}.gx-vault-group-add{position:absolute;top:11px;right:10px;width:32px;height:32px;margin:0;display:grid;place-items:center;border:1px solid #4b5a65;border-radius:10px;background:linear-gradient(145deg,#26313a,#151c22);color:#eaf1f4;font-size:19px;font-weight:700;cursor:pointer;transition:border-color .15s,background .15s,color .15s}.gx-vault-group-add:hover{border-color:#54cbd4;background:linear-gradient(145deg,#1b4146,#17262e);color:#a5f5f5}.gx-vault-group[open]{border-color:#45616a;box-shadow:0 10px 28px #0003}
      .gx-vault-group-title{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:54px;padding:13px 15px;list-style:none;cursor:pointer;color:#83e2e8;font-size:11px;font-weight:850;letter-spacing:.12em;text-transform:uppercase}.gx-vault-group-title::-webkit-details-marker{display:none}.gx-vault-group-title:after{content:"＋";color:#aab8c2;font-size:17px;font-weight:400;transition:transform .18s}.gx-vault-group[open]>.gx-vault-group-title{border-bottom:1px solid #ffffff18}.gx-vault-group[open]>.gx-vault-group-title:after{content:"−"}.gx-vault-group-count{margin-left:auto;color:#8796a2;font-size:10px;letter-spacing:0;font-weight:600}
      .gx-vault-entry{padding:13px 15px}.gx-vault-entry+.gx-vault-entry{border-top:1px solid #ffffff18}
      .gx-vault-group-head{display:flex;align-items:center;gap:8px;border-bottom:1px solid #ffffff18}.gx-vault-group-head .gx-vault-group-title{flex:1;border:0}.gx-vault-group-add{width:32px;height:32px;margin-right:10px;border:1px solid #39878b;border-radius:9px;background:#19383c;color:#a5f5f5;font-size:21px;cursor:pointer}.gx-vault-group[open]>.gx-vault-group-head .gx-vault-group-title{border-bottom:0}.gx-vault-entry-open{display:flex;width:100%;align-items:center;justify-content:space-between;padding:13px 15px;border:0;background:transparent;text-align:left;cursor:pointer}.gx-vault-entry-open strong{padding:6px 10px;border:1px solid #347f86;border-radius:8px;background:#16363b;color:#a5f5f5;font-size:13px;font-weight:850}.gx-vault-entry-row{display:flex;align-items:center;justify-content:space-between;gap:8px}.gx-vault-entry-open{flex:1;min-width:0;justify-content:flex-start}.gx-vault-icon.danger{color:#ffabb7;border-color:#70404a;background:#28171d}.gx-vault-icon.danger:hover{background:#3a1c25;border-color:#a45160}.gx-vault-detail-modal{position:fixed;inset:0;z-index:60010;display:flex;align-items:center;justify-content:center;padding:18px;background:#020609cf;backdrop-filter:blur(10px)}.gx-vault-detail-modal[hidden]{display:none}.gx-vault-detail-card{width:min(620px,100%);max-height:90dvh;overflow:auto;padding:22px;border:1px solid #40505b;border-radius:18px;background:linear-gradient(145deg,#1a2229,#0d1217)}.gx-vault-detail-title{display:inline-block;padding:8px 11px;border:1px solid #347f86;border-radius:9px;background:#16363b;color:#a5f5f5;font-size:18px}.gx-vault-detail-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}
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
    const main = document.querySelector("main.wrap");
    if (!main) throw new Error("No se encontró el área principal del portal.");
    root = document.createElement("section");
    root.id = "gxVaultOverlay";
    root.className = "page hidden";
    root.innerHTML = '<section id="gxVaultPanel" aria-label="Accesos - Área privada"><div class="gx-vault-body" id="gxVaultBody"></div></section>';
    main.appendChild(root);
    const backBar = document.getElementById("gxInternalBackBar");
    const backTitle = document.getElementById("gxInternalBackTitle");
    if (backTitle) backTitle.textContent = "Accesos - Área privada";
    if (backBar) backBar.hidden = false;
    const backButton = document.getElementById("gxInternalBackButton");
    if (backButton && !backButton.dataset.vaultBound) { backButton.addEventListener("click", () => closeVault()); backButton.dataset.vaultBound = "1"; }
    return root;
  }
  function closeVault(returnToDashboard = true) {
    if (!root) return;
    const wasOpen = root.classList.contains("is-open");
    root.classList.remove("is-open");
    root.classList.add("hidden");
    const backBar = document.getElementById("gxInternalBackBar"); if (backBar) backBar.hidden = true;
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
    const content = entries.map(item => {
      const id = escapeHtml(item.id);
      return '<article class="gx-vault-entry"><div class="gx-vault-entry-row"><button class="gx-vault-entry-open" type="button" data-open-detail="' + id + '"><strong>' + escapeHtml(item.title || "Acceso") + '</strong></button><div class="gx-vault-inline-actions"><button class="gx-vault-icon" type="button" data-edit-item="' + id + '" title="Editar acceso" aria-label="Editar acceso">✎</button><button class="gx-vault-icon danger" type="button" data-delete-item="' + id + '" title="Eliminar acceso" aria-label="Eliminar acceso">⌫</button></div></div></article>';
    }).join("");
    return '<details class="gx-vault-group"><summary class="gx-vault-group-title"><span>' + escapeHtml(category) + '</span><small class="gx-vault-group-count">' + entries.length + (entries.length === 1 ? " acceso" : " accesos") + '</small></summary><button class="gx-vault-group-add" type="button" data-add-to-category="' + escapeHtml(category) + '" title="Agregar acceso" aria-label="Agregar acceso">＋</button>' + content + '</details>';
  }
  function renderVault() {
    const body = root.querySelector("#gxVaultBody");
    const category = body.querySelector("#gxVaultCategoryFilter")?.value || "";
    const query = (body.querySelector("#gxVaultSearch")?.value || "").toLowerCase();
    const displayCategory = item => item.category === "Managers" ? "Otros" : item.category;
    const filtered = items.filter(item => (!category || displayCategory(item) === category) &&
      [item.title,item.username,displayCategory(item),item.website].join(" ").toLowerCase().includes(query));
    body.innerHTML = `<p class="gx-vault-intro">Tus credenciales se cifran en el servidor con AES-256-GCM. El PIN se verifica en servidor y permanece solo en memoria mientras esta ventana esté abierta.</p>
      <div class="gx-vault-toolbar"><input class="gx-vault-field" id="gxVaultSearch" placeholder="Buscar acceso…" value="${escapeHtml(query)}"><select class="gx-vault-field" id="gxVaultCategoryFilter"><option value="">Todas las categorías</option>${categories.map(c=>`<option value="${c}" ${c===category?"selected":""}>${c}</option>`).join("")}</select><button class="gx-vault-btn primary" id="gxVaultNew" type="button">＋ Agregar acceso</button><button class="gx-vault-btn" id="gxVaultChangePin" type="button">Cambiar PIN</button><button class="gx-vault-btn" id="gxVaultLock" type="button">Bloquear</button></div>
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
    body.querySelectorAll("[data-open-detail]").forEach(btn => btn.addEventListener("click", () => showItemDetail(items.find(i => i.id === btn.dataset.openDetail))));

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
    page.classList.add("is-open");
    const backBar = document.getElementById("gxInternalBackBar"); if (backBar) backBar.hidden = false;
    const backTitle = document.getElementById("gxInternalBackTitle"); if (backTitle) backTitle.textContent = "Accesos - Área privada";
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
    const itemsNode = document.getElementById("gxInternalMenuItems");
    if (!itemsNode) return;
    const allowed = await isOwner();
    const existing = itemsNode.querySelector("[data-gx-vault-open]");
    if (!allowed) { existing?.remove(); closeVault(); return; }
    if (existing) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gx-internal-menu-item";
    button.dataset.gxVaultOpen = "1";
    button.innerHTML = '<span class="gx-internal-menu-item-icon">▣</span><span class="gx-internal-menu-item-label">Grayxon Vault</span><span class="gx-internal-menu-item-arrow">›</span>';
    const logout = itemsNode.querySelector('[data-gx-menu-key="logout"]');
    itemsNode.insertBefore(button, logout || null);
  }

  document.addEventListener("click", e => {
    const button = e.target.closest?.("[data-gx-vault-open]");
    if (!button) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    document.getElementById("gxInternalMenuOverlay")?.classList.remove("is-open");
    openVault();
  }, true);
  async function init() {
    if (!client) return;
    const itemsNode = document.getElementById("gxInternalMenuItems");
    if (itemsNode && !menuObserver) {
      menuObserver = new MutationObserver(() => syncMenu().catch(() => {}));
      menuObserver.observe(itemsNode, { childList: true, subtree: true });
    }
    client.auth.onAuthStateChange((_event, session) => {
      if (session?.user?.id !== OWNER_UID) closeVault(false);
      syncMenu().catch(() => {});
    });
    // No cerrar el Vault al cambiar de pestaña; mantener la vista abierta.
    const roleObserver = new MutationObserver(() => syncMenu().catch(() => {}));
    roleObserver.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    await syncMenu();
    setTimeout(() => syncMenu().catch(() => {}), 900);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
