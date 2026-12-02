/* ==========================================================================
   Interface Minimalista: Tabela de Projetos, Revisão, Exportação e Modais
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.UI = (function() {
  const esc = function(s) { return window.C4B.Utils.escapeHtml(s); };

  function showToast(message, type) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const el = document.createElement("div");
    el.className = "toast " + (type ? "toast-" + type : "");
    el.textContent = message;
    container.appendChild(el);
    setTimeout(function() {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3500);
  }

  function openConfirmModal(title, message, confirmLabel, onConfirm) {
    const overlay = document.getElementById("app-modal");
    const box = document.getElementById("modal-container");
    const titleEl = document.getElementById("modal-title");
    const bodyEl = document.getElementById("modal-body");
    const footerEl = document.getElementById("modal-footer");

    box.classList.remove("modal-wide");
    titleEl.textContent = title;
    bodyEl.textContent = message;
    footerEl.textContent = "";

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "btn btn-sm";
    cancelBtn.textContent = "Cancelar";
    cancelBtn.onclick = closeModal;

    const okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "btn btn-primary btn-sm";
    okBtn.textContent = confirmLabel || "Confirmar";
    okBtn.onclick = function() {
      closeModal();
      if (onConfirm) onConfirm();
    };

    footerEl.appendChild(cancelBtn);
    footerEl.appendChild(okBtn);
    overlay.classList.remove("is-hidden");
  }

  function openInfoModal(title, htmlContent, wide) {
    const overlay = document.getElementById("app-modal");
    const box = document.getElementById("modal-container");
    const titleEl = document.getElementById("modal-title");
    const bodyEl = document.getElementById("modal-body");
    const footerEl = document.getElementById("modal-footer");

    box.classList.toggle("modal-wide", Boolean(wide));
    titleEl.textContent = title;
    bodyEl.innerHTML = htmlContent;
    footerEl.textContent = "";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "btn btn-sm";
    closeBtn.textContent = "Fechar";
    closeBtn.onclick = closeModal;
    footerEl.appendChild(closeBtn);
    overlay.classList.remove("is-hidden");
  }

  function closeModal() {
    const overlay = document.getElementById("app-modal");
    if (overlay) overlay.classList.add("is-hidden");
  }

  function confirmElementDeletion(model, collectionKey, elementId, onDone) {
    const label = window.C4B.Model.resolveElementLabel(model, elementId);
    const dep = window.C4B.Model.findElementDependencies(model, elementId);
    if (dep.totalCount === 0) {
      openConfirmModal(
        "Confirmar exclusão",
        "Deseja remover \"" + label + "\"?",
        "Excluir",
        function() {
          window.C4B.Model.removeElementCascade(model, collectionKey, elementId);
          if (onDone) onDone();
        }
      );
      return;
    }

    const details = [];
    if (dep.impacts.components.length > 0) details.push(dep.impacts.components.length + " componente(s) interno(s)");
    const relTotal = dep.impacts.contextRelationships.length + dep.impacts.containerRelationships.length + dep.impacts.componentRelationships.length;
    if (relTotal > 0) details.push(relTotal + " relacionamento(s) conectado(s)");

    openConfirmModal(
      "Elemento possui dependências",
      "A exclusão de \"" + label + "\" também removerá: " + details.join(", ") + ". Deseja continuar?",
      "Excluir",
      function() {
        window.C4B.Model.removeElementCascade(model, collectionKey, elementId);
        if (onDone) onDone();
      }
    );
  }

  function renderTeamSelector(container, turmaCfg, onSelectTeam) {
    const teamsObj = turmaCfg.teams || {};
    const teamKeys = Object.keys(teamsObj);

    const rowsHtml = teamKeys.map(function(key) {
      const t = teamsObj[key];
      const searchBlob = (t.id + " " + t.name + " " + (t.teamLabel || "") + " " + (t.po || "") + " " + (t.integrantes || "")).toLowerCase();

      return '<tr data-team-search="' + esc(searchBlob) + '">' +
        '<td class="code-mono">' + esc(t.id) + "</td>" +
        '<td><a href="?equipe=' + esc(encodeURIComponent(t.id)) + '" class="project-table-link" data-select-team="' + esc(t.id) + '">' + esc(t.name) + "</a></td>" +
        "<td>" + esc(t.teamLabel || ("Equipe " + t.id)) + "</td>" +
        "<td>" + esc(t.po || "—") + "</td>" +
      "</tr>";
    }).join("");

    container.innerHTML =
      '<div class="projects-page-head">' +
        '<h1 class="projects-page-title">Projetos da turma</h1>' +
        '<p class="projects-page-meta">' +
          esc(turmaCfg.discipline) + " &middot; " +
          esc(turmaCfg.turmaLabel) + " &middot; Semestre " +
          esc(turmaCfg.semester) + " &middot; " +
          teamKeys.length + " equipe(s) cadastrada(s)" +
        "</p>" +
      "</div>" +

      '<div class="projects-toolbar">' +
        '<input type="search" id="team-search-input" class="projects-search-input" placeholder="Buscar por equipe, projeto ou integrante..." aria-label="Buscar projetos">' +
        '<span class="projects-count" id="selector-count">' + teamKeys.length + " projeto(s)</span>" +
      "</div>" +

      '<div class="table-wrap">' +
        '<table class="data-table">' +
          "<thead>" +
            "<tr>" +
              "<th>Código</th>" +
              "<th>Projeto</th>" +
              "<th>Equipe</th>" +
              "<th>Product Owner</th>" +
            "</tr>" +
          "</thead>" +
          '<tbody id="teams-tbody">' + rowsHtml + "</tbody>" +
        "</table>" +
      "</div>";

    container.querySelectorAll("[data-select-team]").forEach(function(link) {
      link.onclick = function(e) {
        e.preventDefault();
        onSelectTeam(link.getAttribute("data-select-team"));
      };
    });

    const searchInput = container.querySelector("#team-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function() {
        const q = searchInput.value.toLowerCase().trim();
        let visible = 0;
        container.querySelectorAll("#teams-tbody tr").forEach(function(row) {
          const txt = row.getAttribute("data-team-search") || "";
          const show = !q || txt.indexOf(q) !== -1;
          row.style.display = show ? "" : "none";
          if (show) visible++;
        });
        const cntEl = container.querySelector("#selector-count");
        if (cntEl) cntEl.textContent = visible + " de " + teamKeys.length + " projeto(s)";
      });
    }
  }

  function renderReviewStep(container, model, validation, onNavigate) {
    const errs = validation.errors || [];
    const warns = validation.warnings || [];

    const errsHtml = errs.length === 0
      ? '<div class="validation-item is-ok"><div class="validation-item-text"><strong>Nenhum erro impeditivo encontrado.</strong><p>Os campos obrigatórios das etapas de modelagem estão preenchidos.</p></div></div>'
      : '<ul class="validation-list">' + errs.map(function(e) {
          return '<li class="validation-item is-error">' +
            '<div class="validation-item-text"><strong>' + esc(e.title) + "</strong><p>" + esc(e.detail) + "</p></div>" +
            '<button type="button" class="btn-inline" data-goto-step="' + esc(e.step) + '">Corrigir</button>' +
          "</li>";
        }).join("") + "</ul>";

    const warnsHtml = warns.length === 0
      ? '<p class="empty-note">Nenhuma sugestão pendente.</p>'
      : '<ul class="validation-list">' + warns.map(function(w) {
          return '<li class="validation-item is-warning">' +
            '<div class="validation-item-text"><strong>' + esc(w.title) + "</strong><p>" + esc(w.detail) + "</p></div>" +
            '<button type="button" class="btn-inline" data-goto-step="' + esc(w.step) + '">Revisar</button>' +
          "</li>";
        }).join("") + "</ul>";

    container.innerHTML =
      '<div class="step-header">' +
        '<h2 class="step-title">Revisão da modelagem</h2>' +
        '<p class="step-lead">Verificação de campos obrigatórios e integridade referencial antes da exportação.</p>' +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row"><h3 class="section-heading">Pendências obrigatórias</h3><span class="section-count">' + errs.length + " item(ns)</span></div>" +
        errsHtml +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row"><h3 class="section-heading">Avisos e sugestões de clareza</h3><span class="section-count">' + warns.length + " item(ns)</span></div>" +
        warnsHtml +
      "</div>";

    container.querySelectorAll("[data-goto-step]").forEach(function(btn) {
      btn.onclick = function() { onNavigate(btn.getAttribute("data-goto-step")); };
    });
  }

  function renderExportStep(container, model, validation, handlers) {
    const p = model.project;
    const m = model.meta;
    const errs = validation.errors || [];
    const filename = window.C4B.PdfExport.buildPdfFilename(model);

    container.innerHTML =
      '<div class="step-header">' +
        '<h2 class="step-title">Exportação do documento e backup</h2>' +
        '<p class="step-lead">Gere o Documento de Arquitetura em PDF pronto para envio no Google Classroom ou salve uma cópia em JSON.</p>' +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row"><h3 class="section-heading">Documento acadêmico em PDF</h3>' +
        (errs.length > 0 ? '<span class="section-count">' + errs.length + " pendência(s) na revisão</span>" : "") + "</div>" +
        '<p class="field-help" style="margin-bottom:12px;">' +
          "Projeto: <strong>" + esc(p.name) + "</strong> (" + esc(p.teamLabel || m.teamId) + ") &middot; " +
          esc(m.discipline) + " (" + esc(m.turmaLabel) + " · " + esc(m.semester) + ")<br>" +
          "Arquivo: <span class=\"code-mono\">" + esc(filename) + "</span>" +
        "</p>" +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-primary" id="btn-export-full-pdf">Baixar documento de arquitetura em PDF</button>' +
          (errs.length > 0 ? '<button type="button" class="btn" data-goto-step="review">Ver pendências</button>' : "") +
        "</div>" +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row"><h3 class="section-heading">Backup e transferência (JSON)</h3></div>' +
        '<p class="field-help" style="margin-bottom:12px;">Use o arquivo JSON para guardar cópia de segurança ou continuar o preenchimento em outro computador.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
          '<button type="button" class="btn btn-sm" id="btn-export-json-main">Exportar JSON</button>' +
          '<button type="button" class="btn btn-sm" id="btn-import-json-main">Importar JSON</button>' +
          '<button type="button" class="btn-link-danger" id="btn-reset-team-data" style="margin-left:8px;">Limpar dados desta equipe</button>' +
        "</div>" +
      "</div>";

    container.querySelector("#btn-export-full-pdf").onclick = handlers.onExportFullPdf;
    container.querySelector("#btn-export-json-main").onclick = handlers.onExportJson;
    container.querySelector("#btn-import-json-main").onclick = handlers.onTriggerImport;
    container.querySelector("#btn-reset-team-data").onclick = handlers.onResetData;

    container.querySelectorAll("[data-goto-step]").forEach(function(btn) {
      btn.onclick = function() { handlers.onNavigate(btn.getAttribute("data-goto-step")); };
    });
  }

  return {
    showToast: showToast,
    openConfirmModal: openConfirmModal,
    openInfoModal: openInfoModal,
    closeModal: closeModal,
    confirmElementDeletion: confirmElementDeletion,
    renderTeamSelector: renderTeamSelector,
    renderReviewStep: renderReviewStep,
    renderExportStep: renderExportStep
  };
})();
