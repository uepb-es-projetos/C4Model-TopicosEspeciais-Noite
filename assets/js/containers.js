/* ==========================================================================
   Etapa 4 — Nível 2: Diagrama de Contêineres (Coluna Única + Tabelas)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.ContainersStep = (function() {
  const esc = function(s) { return window.C4B.Utils.escapeHtml(s); };
  let editingCntId = null;
  let editingRelId = null;

  function resetState() {
    editingCntId = null;
    editingRelId = null;
  }

  function render(container, model, onChange) {
    const c4 = model.c4;
    const cfg = window.C4B.Config;
    const containers = c4.containers || [];
    const persons = c4.persons || [];
    const extSys = c4.externalSystems || [];
    const rels = c4.containerRelationships || [];

    const editCnt = editingCntId ? containers.find(function(x) { return x.id === editingCntId; }) : null;

    const cntListHtml = containers.length === 0
      ? '<p class="empty-note">Nenhum contêiner cadastrado.</p>'
      : '<div class="table-wrap"><table class="data-table">' +
          "<thead><tr><th>ID</th><th>Nome</th><th>Tipo / Tecnologia</th><th>Responsabilidade</th><th style=\"text-align:right;\">Ações</th></tr></thead>" +
          "<tbody>" +
            containers.map(function(c) {
              return "<tr>" +
                '<td class="code-mono">' + esc(c.id) + "</td>" +
                "<td>" + esc(c.name) + "</td>" +
                "<td>" + esc((c.type || "Contêiner") + (c.technology ? " · " + c.technology : "")) + "</td>" +
                "<td>" + esc(c.responsibility || c.description || "—") + "</td>" +
                '<td style="text-align:right;white-space:nowrap;">' +
                  '<button type="button" class="btn-link-action" data-cnt-edit="' + esc(c.id) + '">Editar</button> ' +
                  '<button type="button" class="btn-link-danger" data-cnt-del="' + esc(c.id) + '">Excluir</button>' +
                "</td>" +
              "</tr>";
            }).join("") +
          "</tbody></table></div>";

    const cntElements = [].concat(
      persons.map(function(p) { return { id: p.id, label: p.id + " · " + p.name + " [Pessoa]" }; }),
      containers.map(function(c) { return { id: c.id, label: c.id + " · " + c.name + " [Contêiner]" }; }),
      extSys.map(function(s) { return { id: s.id, label: s.id + " · " + s.name + " [Sistema Externo]" }; })
    );

    const relCardHtml = window.C4B.Relationships.renderRelationshipCard({
      model: model,
      title: "Relacionamentos entre contêineres, atores e sistemas externos",
      relationships: rels,
      elements: cntElements,
      showProtocol: true,
      editingId: editingRelId,
      domPrefix: "cnt-rel",
      emptyMessage: "Nenhum relacionamento cadastrado neste nível.",
      descPlaceholder: "Ex.: Solicita dados acadêmicos"
    });

    container.innerHTML =
      '<div class="step-header">' +
        '<h2 class="step-title">Nível 2 — Diagrama de Contêineres</h2>' +
        '<p class="step-lead">Defina as aplicações executáveis (site, app mobile, API) e bancos de dados que compõem <strong>' + esc(model.project.name || "o sistema") + "</strong>. (Não significa contêiner Docker.)</p>" +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row">' +
          '<h3 class="section-heading">Contêineres do sistema</h3>' +
          '<span class="section-count">' + containers.length + " cadastrado(s)</span>" +
        "</div>" +
        cntListHtml +
        '<div class="inline-form-block">' +
          '<div class="inline-form-title">' + (editCnt ? "Editar contêiner (" + esc(editCnt.id) + ")" : "Adicionar contêiner (parte executável ou banco de dados)") + "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="cnt-name">Nome <span class="req-mark">*</span></label>' +
            '<input type="text" id="cnt-name" class="form-control" placeholder="Ex.: Front-end Web, App Mobile, API Back-end, Banco de Dados" value="' + esc(editCnt ? editCnt.name : "") + '">' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="cnt-type">Tipo <span class="req-mark">*</span></label>' +
            '<select id="cnt-type" class="form-control" style="max-width:300px;">' +
              cfg.CONTAINER_TYPES.map(function(t) {
                const sel = editCnt && editCnt.type === t ? "selected" : "";
                return '<option value="' + esc(t) + '" ' + sel + ">" + esc(t) + "</option>";
              }).join("") +
            "</select>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="cnt-tech">Tecnologia (framework, linguagem ou banco)</label>' +
            '<input type="text" id="cnt-tech" class="form-control" list="cnt-tech-list" placeholder="Ex.: React, Node.js, Spring Boot, PostgreSQL" value="' + esc(editCnt ? editCnt.technology : "") + '">' +
            '<datalist id="cnt-tech-list">' +
              cfg.TECH_SUGGESTIONS.map(function(t) { return '<option value="' + esc(t) + '">'; }).join("") +
            "</datalist>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="cnt-resp">O que faz (responsabilidade) <span class="req-mark">*</span></label>' +
            '<input type="text" id="cnt-resp" class="form-control" placeholder="Ex.: Exibe telas ao usuário, processa regras de negócio ou armazena os dados" value="' + esc(editCnt ? (editCnt.responsibility || editCnt.description) : "") + '">' +
          "</div>" +
          '<div class="inline-form-actions">' +
            '<button type="button" class="btn btn-sm" id="btn-cnt-save">' + (editCnt ? "Atualizar contêiner" : "Adicionar contêiner") + "</button>" +
            (editCnt ? '<button type="button" class="btn-link-action" id="btn-cnt-cancel">Cancelar</button>' : "") +
          "</div>" +
        "</div>" +
      "</div>" +

      relCardHtml;

    const saveCntBtn = container.querySelector("#btn-cnt-save");
    if (saveCntBtn) {
      saveCntBtn.onclick = function() {
        const name = container.querySelector("#cnt-name").value.trim();
        const type = container.querySelector("#cnt-type").value;
        const technology = container.querySelector("#cnt-tech").value.trim();
        const responsibility = container.querySelector("#cnt-resp").value.trim();
        if (!name) { window.C4B.UI.showToast("Informe o nome do contêiner.", "warn"); return; }
        if (!responsibility) { window.C4B.UI.showToast("Informe o que este contêiner faz (responsabilidade).", "warn"); return; }
        if (editingCntId) {
          const item = containers.find(function(x) { return x.id === editingCntId; });
          if (item) {
            item.name = name; item.type = type; item.technology = technology;
            item.responsibility = responsibility; item.description = "";
          }
          editingCntId = null;
        } else {
          containers.push({
            id: window.C4B.Model.nextId(model, "CNT"),
            name: name, type: type, technology: technology,
            responsibility: responsibility, description: ""
          });
        }
        onChange({ rerender: true, updateDiagram: true });
      };
    }

    const cancelCntBtn = container.querySelector("#btn-cnt-cancel");
    if (cancelCntBtn) cancelCntBtn.onclick = function() { editingCntId = null; onChange({ rerender: true }); };
    container.querySelectorAll("[data-cnt-edit]").forEach(function(btn) {
      btn.onclick = function() { editingCntId = btn.getAttribute("data-cnt-edit"); onChange({ rerender: true }); };
    });
    container.querySelectorAll("[data-cnt-del]").forEach(function(btn) {
      btn.onclick = function() {
        const id = btn.getAttribute("data-cnt-del");
        window.C4B.UI.confirmElementDeletion(model, "containers", id, function() {
          if (editingCntId === id) editingCntId = null;
          onChange({ rerender: true, updateDiagram: true });
        });
      };
    });

    window.C4B.Relationships.bindRelationshipEvents(container, {
      domPrefix: "cnt-rel",
      relationships: rels,
      editingId: editingRelId,
      onSave: function(payload) {
        if (payload.id) {
          const item = rels.find(function(r) { return r.id === payload.id; });
          if (item) {
            item.sourceId = payload.sourceId; item.targetId = payload.targetId;
            item.description = payload.description; item.protocol = payload.protocol;
          }
          editingRelId = null;
        } else {
          c4.containerRelationships.push({
            id: window.C4B.Model.nextId(model, "REL"),
            sourceId: payload.sourceId,
            targetId: payload.targetId,
            description: payload.description,
            protocol: payload.protocol
          });
        }
        onChange({ rerender: true, updateDiagram: true });
      },
      onStartEdit: function(id) { editingRelId = id; onChange({ rerender: true }); },
      onCancelEdit: function() { editingRelId = null; onChange({ rerender: true }); },
      onDelete: function(id) {
        c4.containerRelationships = c4.containerRelationships.filter(function(r) { return r.id !== id; });
        if (editingRelId === id) editingRelId = null;
        onChange({ rerender: true, updateDiagram: true });
      }
    });
  }

  return { render: render, resetState: resetState };
})();
