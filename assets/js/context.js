/* ==========================================================================
   Etapa 3 — Nível 1: Diagrama de Contexto (Fiel ao C4 Model: Nome + Descrição)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.ContextStep = (function() {
  const esc = function(s) { return window.C4B.Utils.escapeHtml(s); };
  let editingPersonId = null;
  let editingSysId = null;
  let editingRelId = null;

  function resetState() {
    editingPersonId = null;
    editingSysId = null;
    editingRelId = null;
  }

  function render(container, model, onChange) {
    const c4 = model.c4;
    const persons = c4.persons || [];
    const extSys = c4.externalSystems || [];
    const rels = c4.contextRelationships || [];

    const editPer = editingPersonId ? persons.find(function(x) { return x.id === editingPersonId; }) : null;
    const editSys = editingSysId ? extSys.find(function(x) { return x.id === editingSysId; }) : null;

    const personsHtml = persons.length === 0
      ? '<p class="empty-note">Nenhuma pessoa cadastrada.</p>'
      : '<div class="table-wrap"><table class="data-table">' +
          "<thead><tr><th>ID</th><th>Pessoa / Usuário</th><th>O que faz no sistema</th><th style=\"text-align:right;\">Ações</th></tr></thead>" +
          "<tbody>" +
            persons.map(function(p) {
              const desc = p.description || p.role || "—";
              return "<tr>" +
                '<td class="code-mono">' + esc(p.id) + "</td>" +
                "<td>" + esc(p.name) + "</td>" +
                "<td>" + esc(desc) + "</td>" +
                '<td style="text-align:right;white-space:nowrap;">' +
                  '<button type="button" class="btn-link-action" data-per-edit="' + esc(p.id) + '">Editar</button> ' +
                  '<button type="button" class="btn-link-danger" data-per-del="' + esc(p.id) + '">Excluir</button>' +
                "</td>" +
              "</tr>";
            }).join("") +
          "</tbody></table></div>";

    const sysHtml = extSys.length === 0
      ? '<p class="empty-note">Nenhum sistema externo cadastrado (opcional caso não haja integrações).</p>'
      : '<div class="table-wrap"><table class="data-table">' +
          "<thead><tr><th>ID</th><th>Sistema externo</th><th>Para que é usado</th><th style=\"text-align:right;\">Ações</th></tr></thead>" +
          "<tbody>" +
            extSys.map(function(s) {
              return "<tr>" +
                '<td class="code-mono">' + esc(s.id) + "</td>" +
                "<td>" + esc(s.name) + "</td>" +
                "<td>" + esc(s.purpose || s.description || "—") + "</td>" +
                '<td style="text-align:right;white-space:nowrap;">' +
                  '<button type="button" class="btn-link-action" data-sis-edit="' + esc(s.id) + '">Editar</button> ' +
                  '<button type="button" class="btn-link-danger" data-sis-del="' + esc(s.id) + '">Excluir</button>' +
                "</td>" +
              "</tr>";
            }).join("") +
          "</tbody></table></div>";

    const ctxElements = [
      { id: "SYS_MAIN", label: (model.project.name || "Sistema Principal") + " [Sistema Principal]" }
    ].concat(
      persons.map(function(p) { return { id: p.id, label: p.id + " · " + p.name + " [Pessoa]" }; }),
      extSys.map(function(s) { return { id: s.id, label: s.id + " · " + s.name + " [Sistema Externo]" }; })
    );

    const relCardHtml = window.C4B.Relationships.renderRelationshipCard({
      model: model,
      title: "Relacionamentos (setas entre usuários, sistema e integrações)",
      relationships: rels,
      elements: ctxElements,
      showProtocol: false,
      editingId: editingRelId,
      domPrefix: "ctx-rel",
      emptyMessage: "Nenhum relacionamento cadastrado.",
      descPlaceholder: "Ex.: Consulta vagas e realiza candidaturas"
    });

    container.innerHTML =
      '<div class="step-header">' +
        '<h2 class="step-title">Nível 1 — Contexto</h2>' +
        '<p class="step-lead">Mostre quem usa o sistema <strong>' + esc(model.project.name || "principal") + "</strong> e com quais serviços externos ele se comunica.</p>" +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row">' +
          '<h3 class="section-heading">Pessoas (quem usa o sistema)</h3>' +
          '<span class="section-count">' + persons.length + " cadastrado(s)</span>" +
        "</div>" +
        personsHtml +
        '<div class="inline-form-block">' +
          '<div class="inline-form-title">' + (editPer ? "Editar pessoa (" + esc(editPer.id) + ")" : "Adicionar pessoa / tipo de usuário") + "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="per-name">Nome (tipo de usuário) <span class="req-mark">*</span></label>' +
            '<input type="text" id="per-name" class="form-control" placeholder="Ex.: Cliente, Estudante, Administrador" value="' + esc(editPer ? editPer.name : "") + '">' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="per-desc">O que essa pessoa faz no sistema?</label>' +
            '<input type="text" id="per-desc" class="form-control" placeholder="Ex.: Consulta vagas, envia currículo e acompanha candidaturas" value="' + esc(editPer ? (editPer.description || editPer.role) : "") + '">' +
          "</div>" +
          '<div class="inline-form-actions">' +
            '<button type="button" class="btn btn-sm" id="btn-per-save">' + (editPer ? "Atualizar pessoa" : "Adicionar pessoa") + "</button>" +
            (editPer ? '<button type="button" class="btn-link-action" id="btn-per-cancel">Cancelar</button>' : "") +
          "</div>" +
        "</div>" +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row">' +
          '<h3 class="section-heading">Sistemas externos (serviços de terceiros, opcional)</h3>' +
          '<span class="section-count">' + extSys.length + " cadastrado(s)</span>" +
        "</div>" +
        sysHtml +
        '<div class="inline-form-block">' +
          '<div class="inline-form-title">' + (editSys ? "Editar sistema externo (" + esc(editSys.id) + ")" : "Adicionar sistema externo (se o projeto usar algum serviço pronto)") + "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="sis-name">Nome do sistema externo <span class="req-mark">*</span></label>' +
            '<input type="text" id="sis-name" class="form-control" placeholder="Ex.: Serviço de E-mail, Gateway Pix, Login Google, API ViaCEP" value="' + esc(editSys ? editSys.name : "") + '">' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="sis-purpose">Para que o sistema usa essa integração?</label>' +
            '<input type="text" id="sis-purpose" class="form-control" placeholder="Ex.: Enviar e-mails de confirmação ou buscar endereço pelo CEP" value="' + esc(editSys ? (editSys.purpose || editSys.description) : "") + '">' +
          "</div>" +
          '<div class="inline-form-actions">' +
            '<button type="button" class="btn btn-sm" id="btn-sis-save">' + (editSys ? "Atualizar sistema" : "Adicionar sistema externo") + "</button>" +
            (editSys ? '<button type="button" class="btn-link-action" id="btn-sis-cancel">Cancelar</button>' : "") +
          "</div>" +
        "</div>" +
      "</div>" +

      relCardHtml;

    const savePerBtn = container.querySelector("#btn-per-save");
    if (savePerBtn) {
      savePerBtn.onclick = function() {
        const name = container.querySelector("#per-name").value.trim();
        const description = container.querySelector("#per-desc").value.trim();
        if (!name) { window.C4B.UI.showToast("Informe o nome da pessoa ou usuário.", "warn"); return; }
        if (editingPersonId) {
          const item = persons.find(function(x) { return x.id === editingPersonId; });
          if (item) { item.name = name; item.description = description; }
          editingPersonId = null;
        } else {
          persons.push({ id: window.C4B.Model.nextId(model, "PES"), name: name, role: "", description: description });
        }
        onChange({ rerender: true, updateDiagram: true });
      };
    }
    const cancelPerBtn = container.querySelector("#btn-per-cancel");
    if (cancelPerBtn) cancelPerBtn.onclick = function() { editingPersonId = null; onChange({ rerender: true }); };
    container.querySelectorAll("[data-per-edit]").forEach(function(btn) {
      btn.onclick = function() { editingPersonId = btn.getAttribute("data-per-edit"); onChange({ rerender: true }); };
    });
    container.querySelectorAll("[data-per-del]").forEach(function(btn) {
      btn.onclick = function() {
        const id = btn.getAttribute("data-per-del");
        window.C4B.UI.confirmElementDeletion(model, "persons", id, function() {
          if (editingPersonId === id) editingPersonId = null;
          onChange({ rerender: true, updateDiagram: true });
        });
      };
    });

    const saveSisBtn = container.querySelector("#btn-sis-save");
    if (saveSisBtn) {
      saveSisBtn.onclick = function() {
        const name = container.querySelector("#sis-name").value.trim();
        const purpose = container.querySelector("#sis-purpose").value.trim();
        if (!name) { window.C4B.UI.showToast("Informe o nome do sistema externo.", "warn"); return; }
        if (editingSysId) {
          const item = extSys.find(function(x) { return x.id === editingSysId; });
          if (item) { item.name = name; item.purpose = purpose; item.description = ""; }
          editingSysId = null;
        } else {
          extSys.push({ id: window.C4B.Model.nextId(model, "SIS"), name: name, purpose: purpose, description: "" });
        }
        onChange({ rerender: true, updateDiagram: true });
      };
    }
    const cancelSisBtn = container.querySelector("#btn-sis-cancel");
    if (cancelSisBtn) cancelSisBtn.onclick = function() { editingSysId = null; onChange({ rerender: true }); };
    container.querySelectorAll("[data-sis-edit]").forEach(function(btn) {
      btn.onclick = function() { editingSysId = btn.getAttribute("data-sis-edit"); onChange({ rerender: true }); };
    });
    container.querySelectorAll("[data-sis-del]").forEach(function(btn) {
      btn.onclick = function() {
        const id = btn.getAttribute("data-sis-del");
        window.C4B.UI.confirmElementDeletion(model, "externalSystems", id, function() {
          if (editingSysId === id) editingSysId = null;
          onChange({ rerender: true, updateDiagram: true });
        });
      };
    });

    window.C4B.Relationships.bindRelationshipEvents(container, {
      domPrefix: "ctx-rel",
      relationships: rels,
      editingId: editingRelId,
      onSave: function(payload) {
        if (payload.id) {
          const item = rels.find(function(r) { return r.id === payload.id; });
          if (item) { item.sourceId = payload.sourceId; item.targetId = payload.targetId; item.description = payload.description; }
          editingRelId = null;
        } else {
          c4.contextRelationships.push({
            id: window.C4B.Model.nextId(model, "REL"),
            sourceId: payload.sourceId,
            targetId: payload.targetId,
            description: payload.description
          });
        }
        onChange({ rerender: true, updateDiagram: true });
      },
      onStartEdit: function(id) { editingRelId = id; onChange({ rerender: true }); },
      onCancelEdit: function() { editingRelId = null; onChange({ rerender: true }); },
      onDelete: function(id) {
        c4.contextRelationships = c4.contextRelationships.filter(function(r) { return r.id !== id; });
        if (editingRelId === id) editingRelId = null;
        onChange({ rerender: true, updateDiagram: true });
      }
    });
  }

  return { render: render, resetState: resetState };
})();
