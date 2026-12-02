/* ==========================================================================
   Etapa 1 — Identificação do Projeto (Essencial para C4 + Relatório)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.ProjectStep = (function() {
  const esc = function(s) { return window.C4B.Utils.escapeHtml(s); };
  let academicOpen = false;

  function resetState() {
    academicOpen = false;
  }

  function render(container, model, onChange) {
    const p = model.project;
    const m = model.meta;

    const membersHtml = (p.integrantes || []).map(function(member, idx) {
      return '<span class="tag-item">' +
        "<span>" + esc(member) + "</span>" +
        '<button type="button" class="tag-remove-btn" data-remove-member="' + idx + '" title="Remover">&times;</button>' +
      "</span>";
    }).join("");

    const combinedProblem = [p.problem, (p.objective && p.objective !== p.problem) ? p.objective : ""].filter(Boolean).join("\n");

    container.innerHTML =
      '<div class="step-header">' +
        '<h2 class="step-title">Identificação do projeto</h2>' +
        '<p class="step-lead">Revise o resumo do projeto que será usado na capa do PDF e na caixa principal do Diagrama de Contexto.</p>' +
      "</div>" +

      '<details class="disclosure" id="proj-academic-details"' + (academicOpen ? " open" : "") + ">" +
        "<summary>Dados acadêmicos, equipe e links (" + esc(m.discipline) + " &middot; " + esc(m.turmaLabel) + " &middot; " + (p.integrantes || []).length + " integrante(s))</summary>" +
        '<div class="disclosure-body">' +
          '<div class="form-group">' +
            '<label class="form-label" for="proj-discipline">Disciplina, turma e semestre</label>' +
            '<input type="text" id="proj-discipline" class="form-control" value="' + esc(m.discipline + " · " + m.turmaLabel + " (" + m.semester + ")") + '" readonly>' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="proj-prof">Professor(a)</label>' +
            '<input type="text" id="proj-prof" class="form-control" value="' + esc(m.professor) + '" readonly>' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="proj-team-label">Equipe</label>' +
            '<input type="text" id="proj-team-label" class="form-control" value="' + esc(p.teamLabel) + '">' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="proj-name">Nome do sistema / projeto <span class="req-mark">*</span></label>' +
            '<input type="text" id="proj-name" class="form-control" value="' + esc(p.name) + '">' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label">Integrantes da equipe <span class="req-mark">*</span></label>' +
            '<div class="tag-list">' + (membersHtml || '<span class="field-help">Nenhum integrante informado.</span>') + "</div>" +
            '<div class="inline-add-row">' +
              '<input type="text" id="proj-new-member" class="form-control" placeholder="Nome completo (Papel)">' +
              '<button type="button" class="btn btn-sm" id="btn-add-member">Adicionar</button>' +
            "</div>" +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="proj-repo">Link do repositório ou quadro (opcional)</label>' +
            '<input type="url" id="proj-repo" class="form-control" value="' + esc(p.repoUrl || "") + '" placeholder="https://github.com/...">' +
          "</div>" +
          '<div class="form-group">' +
            '<label class="form-label" for="proj-version">Versão do documento</label>' +
            '<input type="text" id="proj-version" class="form-control" value="' + esc(p.docVersion || "1.0") + '" style="max-width:140px;">' +
          "</div>" +
        "</div>" +
      "</details>" +

      '<div class="doc-section">' +
        '<div class="form-group">' +
          '<label class="form-label" for="proj-desc">Descrição do sistema (aparece no Diagrama de Contexto) <span class="req-mark">*</span></label>' +
          '<textarea id="proj-desc" class="form-control" rows="3" placeholder="Explique de forma direta o que o sistema faz...">' + esc(p.description) + "</textarea>" +
        "</div>" +
        '<div class="form-group">' +
          '<label class="form-label" for="proj-problem">Problema que resolve e objetivo principal</label>' +
          '<textarea id="proj-problem" class="form-control" rows="2" placeholder="Ex.: Centralizar vagas de estágio locais e facilitar a candidatura dos estudantes">' + esc(combinedProblem) + "</textarea>" +
        "</div>" +
        '<div class="form-group">' +
          '<label class="form-label" for="proj-audience">Público-alvo (quem vai usar o sistema)</label>' +
          '<input type="text" id="proj-audience" class="form-control" value="' + esc(p.targetAudience) + '" placeholder="Ex.: Estudantes universitários e empresas locais">' +
        "</div>" +
      "</div>";

    const detailsEl = container.querySelector("#proj-academic-details");
    if (detailsEl) {
      detailsEl.addEventListener("toggle", function() {
        academicOpen = detailsEl.open;
      });
    }

    function bindField(id, key) {
      const el = container.querySelector("#" + id);
      if (!el) return;
      el.addEventListener("input", function() {
        p[key] = el.value;
        if (key === "problem") p.objective = "";
        onChange({});
      });
    }

    bindField("proj-team-label", "teamLabel");
    bindField("proj-name", "name");
    bindField("proj-desc", "description");
    bindField("proj-problem", "problem");
    bindField("proj-audience", "targetAudience");
    bindField("proj-version", "docVersion");
    bindField("proj-repo", "repoUrl");

    container.querySelectorAll("[data-remove-member]").forEach(function(btn) {
      btn.onclick = function() {
        p.integrantes.splice(parseInt(btn.getAttribute("data-remove-member"), 10), 1);
        onChange({ rerender: true });
      };
    });

    const addMemberBtn = container.querySelector("#btn-add-member");
    const newMemberInput = container.querySelector("#proj-new-member");
    if (addMemberBtn && newMemberInput) {
      const addMember = function() {
        const val = newMemberInput.value.trim();
        if (!val) return;
        p.integrantes.push(val);
        onChange({ rerender: true });
      };
      addMemberBtn.onclick = addMember;
      newMemberInput.addEventListener("keydown", function(e) {
        if (e.key === "Enter") {
          e.preventDefault();
          addMember();
        }
      });
    }
  }

  return { render: render, resetState: resetState };
})();
