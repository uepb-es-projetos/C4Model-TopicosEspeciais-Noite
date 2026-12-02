/* ==========================================================================
   Etapa 2 — Decisões Arquiteturais (Enxuto para Projetos Full-Stack)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.ArchitectureStep = (function() {
  const esc = function(s) { return window.C4B.Utils.escapeHtml(s); };
  let editingAdrId = null;
  let patternsOpen = false;

  function resetState() {
    editingAdrId = null;
    patternsOpen = false;
  }

  function render(container, model, onChange) {
    const arch = model.architecture;
    const cfg = window.C4B.Config;

    const styleChecks = cfg.ARCHITECTURE_STYLES.map(function(st) {
      const selected = arch.primaryStyles.indexOf(st) !== -1;
      return '<label class="check-row">' +
        '<input type="checkbox" data-arch-style="' + esc(st) + '" ' + (selected ? "checked" : "") + ">" +
        "<span>" + esc(st) + "</span>" +
      "</label>";
    }).join("");

    const patternChecks = cfg.COMPLEMENTARY_PATTERNS.map(function(pt) {
      const selected = arch.complementaryPatterns.indexOf(pt) !== -1;
      return '<label class="check-row">' +
        '<input type="checkbox" data-arch-pattern="' + esc(pt) + '" ' + (selected ? "checked" : "") + ">" +
        "<span>" + esc(pt) + "</span>" +
      "</label>";
    }).join("");

    const techTags = (arch.technologies || []).map(function(t, idx) {
      return '<span class="tag-item"><span>' + esc(t) + '</span><button type="button" class="tag-remove-btn" data-remove-tech="' + idx + '">&times;</button></span>';
    }).join("");

    const adrList = arch.adrs || [];
    const editingAdr = editingAdrId ? adrList.find(function(x) { return x.id === editingAdrId; }) : null;

    const adrsHtml = adrList.length === 0
      ? '<p class="empty-note">Nenhuma decisão registrada ainda (opcional).</p>'
      : '<div class="table-wrap"><table class="data-table">' +
          "<thead><tr><th>ID</th><th>Decisão</th><th>O que foi definido</th><th>Motivo</th><th style=\"text-align:right;\">Ações</th></tr></thead>" +
          "<tbody>" +
            adrList.map(function(adr) {
              return "<tr>" +
                '<td class="code-mono">' + esc(adr.id) + "</td>" +
                "<td>" + esc(adr.title) + "</td>" +
                "<td>" + esc(adr.decision) + "</td>" +
                "<td>" + esc(adr.justification || adr.consequences || "—") + "</td>" +
                '<td style="text-align:right;white-space:nowrap;">' +
                  '<button type="button" class="btn-link-action" data-adr-edit="' + esc(adr.id) + '">Editar</button> ' +
                  '<button type="button" class="btn-link-danger" data-adr-del="' + esc(adr.id) + '">Excluir</button>' +
                "</td>" +
              "</tr>";
            }).join("") +
          "</tbody></table></div>";

    container.innerHTML =
      '<div class="step-header">' +
        '<h2 class="step-title">Decisões arquiteturais</h2>' +
        '<p class="step-lead">Informe como o projeto está organizado e as tecnologias principais utilizadas pela equipe.</p>' +
      "</div>" +

      '<div class="doc-section">' +
        '<div class="form-group">' +
          '<label class="form-label">Arquitetura adotada (pode marcar mais de uma opção) <span class="req-mark">*</span></label>' +
          '<div class="check-list-grid">' + styleChecks + "</div>" +
        "</div>" +
        '<div class="form-group">' +
          '<label class="form-label" for="arch-other-style">Outra arquitetura (se marcou "Outra arquitetura")</label>' +
          '<input type="text" id="arch-other-style" class="form-control" value="' + esc(arch.otherStyle || "") + '" placeholder="Ex.: Monólito Modular">' +
        "</div>" +
        '<div class="form-group">' +
          '<label class="form-label">Tecnologias principais (front-end, back-end e banco de dados)</label>' +
          '<div class="tag-list">' + (techTags || '<span class="field-help">Nenhuma tecnologia adicionada.</span>') + "</div>" +
          '<div class="inline-add-row">' +
            '<input type="text" id="arch-new-tech" class="form-control" list="arch-tech-datalist" placeholder="Ex.: React, Node.js, PostgreSQL">' +
            '<datalist id="arch-tech-datalist">' +
              cfg.TECH_SUGGESTIONS.map(function(t) { return '<option value="' + esc(t) + '">'; }).join("") +
            "</datalist>" +
            '<button type="button" class="btn btn-sm" id="btn-add-tech">Adicionar</button>' +
          "</div>" +
        "</div>" +
        '<div class="form-group">' +
          '<label class="form-label" for="arch-justification">Justificativa da escolha (por que essa arquitetura atende bem ao projeto?) <span class="req-mark">*</span></label>' +
          '<textarea id="arch-justification" class="form-control" rows="3" placeholder="Ex.: Cliente-servidor com API REST facilita dividir o desenvolvimento entre front-end e back-end no semestre">' + esc(arch.justification) + "</textarea>" +
        "</div>" +
      "</div>" +

      '<details class="disclosure" id="arch-patterns-details"' + (patternsOpen ? " open" : "") + ">" +
        "<summary>Padrões de código, limitações e requisitos não funcionais (opcional)</summary>" +
        '<div class="disclosure-body">' +
          '<div class="form-group">' +
            '<label class="form-label">Padrões complementares (ex.: MVC, Repository, REST)</label>' +
            '<div class="check-list-grid">' + patternChecks + "</div>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="arch-alternatives">Alternativas descartadas e limitações da escolha</label>' +
            '<textarea id="arch-alternatives" class="form-control" rows="2" placeholder="Ex.: Não usamos microsserviços pela complexidade de deploy no prazo da disciplina">' + esc(arch.alternativesConsidered) + "</textarea>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="arch-nfr">Requisitos não funcionais e restrições (segurança, prazo, hospedagem)</label>' +
            '<textarea id="arch-nfr" class="form-control" rows="2" placeholder="Ex.: Autenticação JWT, responsividade mobile e hospedagem gratuita">' + esc(arch.nonFunctionalRequirements) + "</textarea>" +
          "</div>" +
        "</div>" +
      "</details>" +

      '<details class="disclosure"' + (adrList.length > 0 || editingAdrId ? " open" : "") + ">" +
        "<summary>Registro de decisões técnicas — ADR (opcional · " + adrList.length + " cadastrada(s))</summary>" +
        '<div class="disclosure-body">' +
          adrsHtml +
          '<div class="inline-form-block">' +
            '<div class="inline-form-title">' + (editingAdr ? "Editar " + esc(editingAdr.id) : "Registrar decisão técnica (ex.: escolha do banco de dados ou login)") + "</div>" +
            '<div class="form-group">' +
              '<label class="form-label" for="adr-title">Assunto da decisão <span class="req-mark">*</span></label>' +
              '<input type="text" id="adr-title" class="form-control" placeholder="Ex.: Banco de dados principal" value="' + esc(editingAdr ? editingAdr.title : "") + '">' +
            "</div>" +
            '<div class="form-group">' +
              '<label class="form-label" for="adr-decision">O que a equipe decidiu <span class="req-mark">*</span></label>' +
              '<input type="text" id="adr-decision" class="form-control" placeholder="Ex.: Utilizar PostgreSQL" value="' + esc(editingAdr ? editingAdr.decision : "") + '">' +
            "</div>" +
            '<div class="form-group">' +
              '<label class="form-label" for="adr-just">Motivo da escolha</label>' +
              '<input type="text" id="adr-just" class="form-control" placeholder="Ex.: Dados relacionais com integridade e fácil hospedagem" value="' + esc(editingAdr ? editingAdr.justification : "") + '">' +
            "</div>" +
            '<div class="inline-form-actions">' +
              '<button type="button" class="btn btn-sm" id="btn-adr-save">' + (editingAdr ? "Atualizar decisão" : "Adicionar decisão") + "</button>" +
              (editingAdr ? '<button type="button" class="btn-link-action" id="btn-adr-cancel">Cancelar</button>' : "") +
            "</div>" +
          "</div>" +
        "</div>" +
      "</details>";

    container.querySelectorAll("[data-arch-style]").forEach(function(cb) {
      cb.onchange = function() {
        const val = cb.getAttribute("data-arch-style");
        const idx = arch.primaryStyles.indexOf(val);
        if (cb.checked && idx === -1) arch.primaryStyles.push(val);
        else if (!cb.checked && idx !== -1) arch.primaryStyles.splice(idx, 1);
        onChange({});
      };
    });

    container.querySelectorAll("[data-arch-pattern]").forEach(function(cb) {
      cb.onchange = function() {
        const val = cb.getAttribute("data-arch-pattern");
        const idx = arch.complementaryPatterns.indexOf(val);
        if (cb.checked && idx === -1) arch.complementaryPatterns.push(val);
        else if (!cb.checked && idx !== -1) arch.complementaryPatterns.splice(idx, 1);
        onChange({});
      };
    });

    [
      ["arch-other-style", "otherStyle"],
      ["arch-justification", "justification"],
      ["arch-alternatives", "alternativesConsidered"],
      ["arch-nfr", "nonFunctionalRequirements"]
    ].forEach(function(pair) {
      const el = container.querySelector("#" + pair[0]);
      if (el) el.addEventListener("input", function() { arch[pair[1]] = el.value; onChange({}); });
    });

    const addTechBtn = container.querySelector("#btn-add-tech");
    const newTechInput = container.querySelector("#arch-new-tech");
    if (addTechBtn && newTechInput) {
      const addTech = function() {
        const val = newTechInput.value.trim();
        if (!val) return;
        if (arch.technologies.indexOf(val) === -1) arch.technologies.push(val);
        onChange({ rerender: true });
      };
      addTechBtn.onclick = addTech;
      newTechInput.addEventListener("keydown", function(e) {
        if (e.key === "Enter") {
          e.preventDefault();
          addTech();
        }
      });
    }
    const patternsDetailsEl = container.querySelector("#arch-patterns-details");
    if (patternsDetailsEl) {
      patternsDetailsEl.addEventListener("toggle", function() {
        patternsOpen = patternsDetailsEl.open;
      });
    }
    container.querySelectorAll("[data-remove-tech]").forEach(function(btn) {
      btn.onclick = function() {
        arch.technologies.splice(parseInt(btn.getAttribute("data-remove-tech"), 10), 1);
        onChange({ rerender: true });
      };
    });

    const adrSaveBtn = container.querySelector("#btn-adr-save");
    if (adrSaveBtn) {
      adrSaveBtn.onclick = function() {
        const title = container.querySelector("#adr-title").value.trim();
        const decision = container.querySelector("#adr-decision").value.trim();
        const justification = container.querySelector("#adr-just").value.trim();

        if (!title || !decision) {
          window.C4B.UI.showToast("Informe o assunto e o que a equipe decidiu.", "warn");
          return;
        }
        if (editingAdrId) {
          const item = arch.adrs.find(function(x) { return x.id === editingAdrId; });
          if (item) {
            item.title = title;
            item.decision = decision;
            item.justification = justification;
          }
          editingAdrId = null;
        } else {
          arch.adrs.push({
            id: window.C4B.Model.nextId(model, "ADR"),
            title: title,
            status: "Aceita",
            context: "",
            decision: decision,
            justification: justification,
            consequences: ""
          });
        }
        onChange({ rerender: true });
      };
    }

    const adrCancelBtn = container.querySelector("#btn-adr-cancel");
    if (adrCancelBtn) adrCancelBtn.onclick = function() { editingAdrId = null; onChange({ rerender: true }); };

    container.querySelectorAll("[data-adr-edit]").forEach(function(btn) {
      btn.onclick = function() { editingAdrId = btn.getAttribute("data-adr-edit"); onChange({ rerender: true }); };
    });
    container.querySelectorAll("[data-adr-del]").forEach(function(btn) {
      btn.onclick = function() {
        const id = btn.getAttribute("data-adr-del");
        arch.adrs = arch.adrs.filter(function(x) { return x.id !== id; });
        if (editingAdrId === id) editingAdrId = null;
        onChange({ rerender: true });
      };
    });
  }

  return { render: render, resetState: resetState };
})();
