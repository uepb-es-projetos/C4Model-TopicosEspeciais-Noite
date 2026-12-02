/* ==========================================================================
   Etapa 5 — Nível 3: Diagrama de Componentes (Coluna Única + Tabelas)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.ComponentsStep = (function() {
  const esc = function(s) { return window.C4B.Utils.escapeHtml(s); };
  let selectedContainerId = null;
  let editingCmpId = null;
  let editingRelId = null;

  function resetState() {
    selectedContainerId = null;
    editingCmpId = null;
    editingRelId = null;
  }

  function getSelectedContainerId(model) {
    const containers = (model && model.c4 && model.c4.containers) ? model.c4.containers : [];
    if (containers.length === 0) return null;
    if (selectedContainerId && containers.some(function(c) { return c.id === selectedContainerId; })) {
      return selectedContainerId;
    }
    const comps = (model.c4 && model.c4.components) ? model.c4.components : [];
    const withComps = containers.find(function(c) {
      return comps.some(function(cmp) { return cmp.containerId === c.id; });
    });
    const nonDb = containers.find(function(c) { return !window.C4B.Utils.isDatabaseType(c.type); });
    selectedContainerId = (withComps || nonDb || containers[0]).id;
    return selectedContainerId;
  }

  function setSelectedContainerId(id) {
    selectedContainerId = id;
    editingCmpId = null;
    editingRelId = null;
  }

  function render(container, model, onChange) {
    const c4 = model.c4;
    const cfg = window.C4B.Config;
    const containers = c4.containers || [];
    const activeCntId = getSelectedContainerId(model);
    const activeCnt = containers.find(function(c) { return c.id === activeCntId; });

    if (containers.length === 0) {
      container.innerHTML =
        '<div class="step-header">' +
          '<h2 class="step-title">Nível 3 — Diagrama de Componentes</h2>' +
          '<p class="step-lead">Cadastre ao menos um contêiner na etapa anterior (Contêineres) para detalhar seus módulos internos.</p>' +
        "</div>";
      return;
    }

    const components = (c4.components || []).filter(function(cmp) { return cmp.containerId === activeCntId; });
    const rels = (c4.componentRelationships || []).filter(function(r) { return r.containerId === activeCntId; });
    const editCmp = editingCmpId ? components.find(function(x) { return x.id === editingCmpId; }) : null;

    const cntSelectorOptions = containers.map(function(c) {
      const count = (c4.components || []).filter(function(cmp) { return cmp.containerId === c.id; }).length;
      return '<option value="' + esc(c.id) + '" ' + (c.id === activeCntId ? "selected" : "") + ">" +
        esc(c.id + " · " + c.name + " (" + count + " componente(s))") +
      "</option>";
    }).join("");

    const cmpListHtml = components.length === 0
      ? '<p class="empty-note">Nenhum componente cadastrado para <strong>' + esc(activeCnt.name) + "</strong>. (Bancos de dados normalmente não precisam desse detalhamento.)</p>"
      : '<div class="table-wrap"><table class="data-table">' +
          "<thead><tr><th>ID</th><th>Componente</th><th>Tipo / Tecnologia</th><th>Responsabilidade</th><th style=\"text-align:right;\">Ações</th></tr></thead>" +
          "<tbody>" +
            components.map(function(cmp) {
              return "<tr>" +
                '<td class="code-mono">' + esc(cmp.id) + "</td>" +
                "<td>" + esc(cmp.name) + "</td>" +
                "<td>" + esc((cmp.type || "Componente") + (cmp.technology ? " · " + cmp.technology : "")) + "</td>" +
                "<td>" + esc(cmp.responsibility || cmp.description || "—") + "</td>" +
                '<td style="text-align:right;white-space:nowrap;">' +
                  '<button type="button" class="btn-link-action" data-cmp-edit="' + esc(cmp.id) + '">Editar</button> ' +
                  '<button type="button" class="btn-link-danger" data-cmp-del="' + esc(cmp.id) + '">Excluir</button>' +
                "</td>" +
              "</tr>";
            }).join("") +
          "</tbody></table></div>";

    const cmpElements = [].concat(
      components.map(function(cmp) { return { id: cmp.id, label: cmp.id + " · " + cmp.name + " [Componente]" }; }),
      containers.filter(function(c) { return c.id !== activeCntId; }).map(function(c) {
        return { id: c.id, label: c.id + " · " + c.name + " [Contêiner]" };
      }),
      (c4.persons || []).map(function(p) { return { id: p.id, label: p.id + " · " + p.name + " [Pessoa]" }; }),
      (c4.externalSystems || []).map(function(s) { return { id: s.id, label: s.id + " · " + s.name + " [Sistema Externo]" }; })
    );

    const relCardHtml = window.C4B.Relationships.renderRelationshipCard({
      model: model,
      title: "Dependências e relacionamentos de " + activeCnt.name,
      relationships: rels,
      elements: cmpElements,
      showProtocol: true,
      editingId: editingRelId,
      domPrefix: "cmp-rel",
      emptyMessage: "Nenhuma dependência cadastrada para este contêiner.",
      descPlaceholder: "Ex.: Valida credenciais e gera token JWT"
    });

    container.innerHTML =
      '<div class="step-header">' +
        '<h2 class="step-title">Nível 3 — Diagrama de Componentes</h2>' +
        '<p class="step-lead">Selecione um contêiner (app ou API) e descreva seus módulos internos e dependências.</p>' +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="form-group">' +
          '<label class="form-label" for="cmp-container-select">Contêiner selecionado para detalhamento</label>' +
          '<select id="cmp-container-select" class="form-control">' + cntSelectorOptions + "</select>" +
        "</div>" +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="section-heading-row">' +
          '<h3 class="section-heading">Componentes de ' + esc(activeCnt.name) + " (módulos internos)</h3>" +
          '<span class="section-count">' + components.length + " cadastrado(s)</span>" +
        "</div>" +
        cmpListHtml +
        '<div class="inline-form-block">' +
          '<div class="inline-form-title">' + (editCmp ? "Editar componente (" + esc(editCmp.id) + ")" : "Adicionar componente em " + esc(activeCnt.name)) + "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="cmp-name">Nome do componente (módulo interno) <span class="req-mark">*</span></label>' +
            '<input type="text" id="cmp-name" class="form-control" placeholder="Ex.: Módulo de Autenticação, Controlador de Vagas, Serviço de Pedidos" value="' + esc(editCmp ? editCmp.name : "") + '">' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="cmp-type">Tipo / tecnologia (opcional)</label>' +
            '<input type="text" id="cmp-type" class="form-control" list="cmp-type-list" placeholder="Ex.: Controller, Service, Repository, Express Router, React Hook" value="' + esc(editCmp ? [editCmp.type, editCmp.technology].filter(Boolean).join(": ") : "") + '">' +
            '<datalist id="cmp-type-list">' +
              cfg.COMPONENT_TYPES.map(function(t) { return '<option value="' + esc(t) + '">'; }).join("") +
            "</datalist>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="cmp-resp">O que faz (responsabilidade) <span class="req-mark">*</span></label>' +
            '<input type="text" id="cmp-resp" class="form-control" placeholder="Ex.: Valida login e gera token JWT, ou consulta pedidos no banco" value="' + esc(editCmp ? (editCmp.responsibility || editCmp.description) : "") + '">' +
          "</div>" +
          '<div class="inline-form-actions">' +
            '<button type="button" class="btn btn-sm" id="btn-cmp-save">' + (editCmp ? "Atualizar componente" : "Adicionar componente") + "</button>" +
            (editCmp ? '<button type="button" class="btn-link-action" id="btn-cmp-cancel">Cancelar</button>' : "") +
          "</div>" +
        "</div>" +
      "</div>" +

      relCardHtml;

    const selEl = container.querySelector("#cmp-container-select");
    if (selEl) {
      selEl.onchange = function() {
        setSelectedContainerId(selEl.value);
        onChange({ rerender: true, updateDiagram: true });
      };
    }

    const saveCmpBtn = container.querySelector("#btn-cmp-save");
    if (saveCmpBtn) {
      saveCmpBtn.onclick = function() {
        const name = container.querySelector("#cmp-name").value.trim();
        const type = container.querySelector("#cmp-type").value.trim() || "Módulo";
        const responsibility = container.querySelector("#cmp-resp").value.trim();
        if (!name) { window.C4B.UI.showToast("Informe o nome do componente.", "warn"); return; }
        if (!responsibility) { window.C4B.UI.showToast("Informe o que este componente faz (responsabilidade).", "warn"); return; }
        if (editingCmpId) {
          const item = c4.components.find(function(x) { return x.id === editingCmpId; });
          if (item) {
            item.name = name; item.type = type; item.technology = "";
            item.responsibility = responsibility; item.description = "";
          }
          editingCmpId = null;
        } else {
          c4.components.push({
            id: window.C4B.Model.nextId(model, "CMP"),
            containerId: activeCntId,
            name: name, type: type, technology: "",
            responsibility: responsibility, description: ""
          });
        }
        onChange({ rerender: true, updateDiagram: true });
      };
    }

    const cancelCmpBtn = container.querySelector("#btn-cmp-cancel");
    if (cancelCmpBtn) cancelCmpBtn.onclick = function() { editingCmpId = null; onChange({ rerender: true }); };
    container.querySelectorAll("[data-cmp-edit]").forEach(function(btn) {
      btn.onclick = function() { editingCmpId = btn.getAttribute("data-cmp-edit"); onChange({ rerender: true }); };
    });
    container.querySelectorAll("[data-cmp-del]").forEach(function(btn) {
      btn.onclick = function() {
        const id = btn.getAttribute("data-cmp-del");
        window.C4B.UI.confirmElementDeletion(model, "components", id, function() {
          if (editingCmpId === id) editingCmpId = null;
          onChange({ rerender: true, updateDiagram: true });
        });
      };
    });

    window.C4B.Relationships.bindRelationshipEvents(container, {
      domPrefix: "cmp-rel",
      relationships: rels,
      editingId: editingRelId,
      onSave: function(payload) {
        if (payload.id) {
          const item = c4.componentRelationships.find(function(r) { return r.id === payload.id; });
          if (item) {
            item.sourceId = payload.sourceId; item.targetId = payload.targetId;
            item.description = payload.description; item.protocol = payload.protocol;
          }
          editingRelId = null;
        } else {
          c4.componentRelationships.push({
            id: window.C4B.Model.nextId(model, "REL"),
            containerId: activeCntId,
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
        c4.componentRelationships = c4.componentRelationships.filter(function(r) { return r.id !== id; });
        if (editingRelId === id) editingRelId = null;
        onChange({ rerender: true, updateDiagram: true });
      }
    });
  }

  return {
    render: render,
    getSelectedContainerId: getSelectedContainerId,
    setSelectedContainerId: setSelectedContainerId,
    resetState: resetState
  };
})();
