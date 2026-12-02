/* ==========================================================================
   Editor Compartilhado de Relacionamentos C4 (Tabela + Formulário em Coluna Única)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.Relationships = (function() {
  const esc = function(s) { return window.C4B.Utils.escapeHtml(s); };

  function renderRelationshipCard(opts) {
    const rels = opts.relationships || [];
    const elements = opts.elements || [];
    const showProtocol = Boolean(opts.showProtocol);
    const editingId = opts.editingId || null;
    const prefix = opts.domPrefix || "rel";

    let listHtml = "";
    if (rels.length === 0) {
      listHtml = '<p class="empty-note">' + esc(opts.emptyMessage || "Nenhum relacionamento cadastrado.") + "</p>";
    } else {
      listHtml = '<div class="table-wrap"><table class="data-table">' +
        "<thead><tr>" +
          "<th>ID</th><th>Origem</th><th>Destino</th><th>Interação</th>" +
          (showProtocol ? "<th>Protocolo</th>" : "") +
          '<th style="text-align:right;">Ações</th>' +
        "</tr></thead><tbody>" +
        rels.map(function(r) {
          const srcLabel = window.C4B.Model.resolveElementLabel(opts.model, r.sourceId);
          const tgtLabel = window.C4B.Model.resolveElementLabel(opts.model, r.targetId);
          return "<tr>" +
            '<td class="code-mono">' + esc(r.id) + "</td>" +
            "<td>" + esc(srcLabel) + "</td>" +
            "<td>" + esc(tgtLabel) + "</td>" +
            "<td>" + esc(r.description || "—") + "</td>" +
            (showProtocol ? "<td>" + esc(r.protocol || "—") + "</td>" : "") +
            '<td style="text-align:right;white-space:nowrap;">' +
              '<button type="button" class="btn-link-action" data-rel-edit="' + esc(r.id) + '">Editar</button> ' +
              '<button type="button" class="btn-link-danger" data-rel-del="' + esc(r.id) + '">Excluir</button>' +
            "</td>" +
          "</tr>";
        }).join("") +
        "</tbody></table></div>";
    }

    const editingRel = editingId ? rels.find(function(r) { return r.id === editingId; }) : null;
    const optionsHtml = elements.map(function(el) {
      return '<option value="' + esc(el.id) + '">' + esc(el.label) + "</option>";
    }).join("");

    const protoDatalistId = prefix + "-proto-list";
    const protoFieldHtml = showProtocol ? (
      '<div class="form-group">' +
        '<label class="form-label" for="' + prefix + '-protocol">Tecnologia / Protocolo (como se comunicam?)</label>' +
        '<input type="text" id="' + prefix + '-protocol" class="form-control" list="' + protoDatalistId + '" placeholder="Ex.: HTTPS / REST, SQL, WebSocket" value="' + esc(editingRel ? editingRel.protocol : "") + '">' +
        '<datalist id="' + protoDatalistId + '">' +
          window.C4B.Config.PROTOCOL_SUGGESTIONS.map(function(p) { return '<option value="' + esc(p) + '">'; }).join("") +
        "</datalist>" +
      "</div>"
    ) : "";

    const editorHtml = (elements.length < 2)
      ? '<p class="field-help" style="margin-top:8px;">Cadastre pelo menos dois elementos acima antes de criar relacionamentos.</p>'
      : '<div class="inline-form-block">' +
          '<div class="inline-form-title">' + (editingRel ? "Editar relacionamento (" + esc(editingRel.id) + ")" : "Adicionar relacionamento (seta entre elementos)") + "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="' + prefix + '-source">Origem (quem inicia a ação) <span class="req-mark">*</span></label>' +
            '<select id="' + prefix + '-source" class="form-control"><option value="">Selecione quem inicia...</option>' + optionsHtml + "</select>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="' + prefix + '-target">Destino (quem recebe a ação) <span class="req-mark">*</span></label>' +
            '<select id="' + prefix + '-target" class="form-control"><option value="">Selecione quem recebe...</option>' + optionsHtml + "</select>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="' + prefix + '-desc">O que acontece nessa seta? (descrição da interação) <span class="req-mark">*</span></label>' +
            '<input type="text" id="' + prefix + '-desc" class="form-control" placeholder="' + esc(opts.descPlaceholder || "Ex.: Consulta notas e atividades") + '" value="' + esc(editingRel ? editingRel.description : "") + '">' +
          "</div>" +
          protoFieldHtml +
          '<div class="inline-form-actions">' +
            '<button type="button" class="btn btn-sm" id="' + prefix + '-save-btn">' + (editingRel ? "Atualizar relacionamento" : "Adicionar relacionamento") + "</button>" +
            (editingRel ? '<button type="button" class="btn-link-action" id="' + prefix + '-cancel-btn">Cancelar</button>' : "") +
          "</div>" +
        "</div>";

    return '<div class="doc-section">' +
      '<div class="section-heading-row">' +
        '<h3 class="section-heading">' + esc(opts.title || "Relacionamentos") + "</h3>" +
        '<span class="section-count">' + rels.length + " cadastrado(s)</span>" +
      "</div>" +
      listHtml +
      editorHtml +
    "</div>";
  }

  function bindRelationshipEvents(containerEl, opts) {
    const prefix = opts.domPrefix || "rel";
    const editingRel = opts.editingId ? (opts.relationships || []).find(function(r) { return r.id === opts.editingId; }) : null;

    const srcEl = containerEl.querySelector("#" + prefix + "-source");
    const tgtEl = containerEl.querySelector("#" + prefix + "-target");
    if (srcEl && editingRel) srcEl.value = editingRel.sourceId || "";
    if (tgtEl && editingRel) tgtEl.value = editingRel.targetId || "";

    const saveBtn = containerEl.querySelector("#" + prefix + "-save-btn");
    if (saveBtn) {
      saveBtn.onclick = function() {
        const sourceId = srcEl ? srcEl.value : "";
        const targetId = tgtEl ? tgtEl.value : "";
        const descEl = containerEl.querySelector("#" + prefix + "-desc");
        const protoEl = containerEl.querySelector("#" + prefix + "-protocol");
        const description = descEl ? descEl.value.trim() : "";
        const protocol = protoEl ? protoEl.value.trim() : "";

        if (!sourceId || !targetId) {
          window.C4B.UI.showToast("Selecione a origem e o destino do relacionamento.", "warn");
          return;
        }
        if (sourceId === targetId) {
          window.C4B.UI.showToast("Origem e destino não podem ser o mesmo elemento.", "warn");
          return;
        }
        if (!description) {
          window.C4B.UI.showToast("Descreva a interação do relacionamento.", "warn");
          return;
        }
        opts.onSave({ id: opts.editingId, sourceId: sourceId, targetId: targetId, description: description, protocol: protocol });
      };
    }

    const cancelBtn = containerEl.querySelector("#" + prefix + "-cancel-btn");
    if (cancelBtn) cancelBtn.onclick = function() { opts.onCancelEdit(); };

    containerEl.querySelectorAll("[data-rel-edit]").forEach(function(btn) {
      btn.onclick = function() { opts.onStartEdit(btn.getAttribute("data-rel-edit")); };
    });

    containerEl.querySelectorAll("[data-rel-del]").forEach(function(btn) {
      btn.onclick = function() { opts.onDelete(btn.getAttribute("data-rel-del")); };
    });
  }

  return {
    renderRelationshipCard: renderRelationshipCard,
    bindRelationshipEvents: bindRelationshipEvents
  };
})();
