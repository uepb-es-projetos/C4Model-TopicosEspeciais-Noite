/* ==========================================================================
   Validação Didática da Modelagem C4 (Erros Impeditivos vs Sugestões)
   Nota: O preenchimento completo não atesta correção arquitetural técnica.
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.Validation = (function() {
  function existsInIds(id, idsSet) {
    return idsSet.has(id);
  }

  function validateModel(model, turmaCfg) {
    const errors = [];
    const warnings = [];
    const cfg = turmaCfg || window.TURMA_CONFIG || {};
    const requireLevel4 = Boolean(cfg.requireLevel4);

    if (!model) return { errors: errors, warnings: warnings, stepStates: {}, progressPct: 0 };

    const p = model.project || {};
    const a = model.architecture || {};
    const c4 = model.c4 || {};

    // Etapa 1: Projeto
    if (!p.name || !p.name.trim()) {
      errors.push({
        step: "project",
        title: "Nome do projeto não informado",
        detail: "Informe o nome do sistema principal na Etapa 1 para identificá-lo nos diagramas e no PDF."
      });
    }
    if (!p.description || !p.description.trim()) {
      errors.push({
        step: "project",
        title: "Descrição do projeto ausente",
        detail: "Adicione uma breve descrição do sistema na Etapa 1. Ela aparece dentro da caixa do sistema no Nível 1."
      });
    }
    if (!(p.problem && p.problem.trim()) && !(p.objective && p.objective.trim())) {
      warnings.push({
        step: "project",
        title: "Problema e objetivo principal não preenchidos",
        detail: "Registrar o problema que o software resolve e seu objetivo enriquece o Documento de Arquitetura em PDF."
      });
    }
    if (!p.integrantes || p.integrantes.length === 0) {
      errors.push({
        step: "project",
        title: "Lista de integrantes vazia",
        detail: "Inclua os integrantes da equipe na Etapa 1 para constarem na capa do documento acadêmico."
      });
    }

    // Etapa 2: Arquitetura
    if (!a.primaryStyles || a.primaryStyles.length === 0) {
      errors.push({
        step: "architecture",
        title: "Nenhuma arquitetura principal selecionada",
        detail: "Selecione ao menos um estilo arquitetural (ou 'Outra arquitetura') na Etapa 2."
      });
    }
    if (!a.justification || !a.justification.trim()) {
      errors.push({
        step: "architecture",
        title: "Justificativa da escolha arquitetural ausente",
        detail: "Explique por que a equipe optou por essa arquitetura considerando o contexto do projeto."
      });
    }
    if (!a.technologies || a.technologies.length === 0) {
      warnings.push({
        step: "architecture",
        title: "Tecnologias principais não informadas",
        detail: "Adicione as tecnologias usadas no front-end, back-end e banco de dados na Etapa 2."
      });
    }

    // Etapa 3: Nível 1 — Contexto
    const persons = c4.persons || [];
    const extSys = c4.externalSystems || [];
    const ctxRels = c4.contextRelationships || [];

    if (persons.length === 0) {
      errors.push({
        step: "context",
        title: "Nenhuma pessoa/ator cadastrado no Nível 1",
        detail: "O Diagrama de Contexto precisa identificar quem utiliza o sistema (ex.: Estudante, Cliente, Administrador)."
      });
    }

    persons.forEach(function(per) {
      if (!per.name || !per.name.trim()) {
        errors.push({ step: "context", title: per.id + " sem nome", detail: "Informe o nome da pessoa/ator." });
      }
      if (!(per.description && per.description.trim()) && !(per.role && per.role.trim())) {
        warnings.push({ step: "context", title: per.id + " (" + (per.name || "ator") + ") sem descrição", detail: "Explique o que essa pessoa faz no sistema." });
      }
    });

    extSys.forEach(function(sis) {
      if (!sis.name || !sis.name.trim()) {
        errors.push({ step: "context", title: sis.id + " sem nome", detail: "Informe o nome do sistema externo." });
      }
      if (!(sis.purpose && sis.purpose.trim()) && !(sis.description && sis.description.trim())) {
        warnings.push({ step: "context", title: sis.id + " (" + (sis.name || "sistema") + ") sem descrição", detail: "Descreva para que essa integração é usada." });
      }
    });

    if (ctxRels.length === 0) {
      errors.push({
        step: "context",
        title: "Nenhum relacionamento cadastrado no Nível 1 (Contexto)",
        detail: "Cadastre ao menos uma interação conectando os atores ao sistema principal (e aos sistemas externos, se houver)."
      });
    }

    const ctxValidIds = new Set(["SYS_MAIN"]);
    persons.forEach(function(x) { ctxValidIds.add(x.id); });
    extSys.forEach(function(x) { ctxValidIds.add(x.id); });

    const ctxPairs = new Set();
    const ctxConnected = new Set();
    ctxRels.forEach(function(rel) {
      if (!existsInIds(rel.sourceId, ctxValidIds) || !existsInIds(rel.targetId, ctxValidIds)) {
        errors.push({ step: "context", title: rel.id + " possui referência inexistente", detail: "Um dos elementos desse relacionamento foi removido ou é inválido." });
      }
      if (rel.sourceId === rel.targetId) {
        warnings.push({ step: "context", title: rel.id + " aponta para o mesmo elemento", detail: "Verifique se origem e destino devem ser diferentes no Diagrama de Contexto." });
      }
      if (!rel.description || !rel.description.trim()) {
        errors.push({ step: "context", title: rel.id + " sem descrição da interação", detail: "Todo relacionamento no C4 Model deve explicar o que acontece (ex.: Consulta notas)." });
      }
      const pairKey = rel.sourceId + "->" + rel.targetId;
      if (ctxPairs.has(pairKey)) {
        warnings.push({ step: "context", title: "Relacionamento duplicado no Nível 1 (" + rel.id + ")", detail: "Já existe outra seta com a mesma origem e destino. Considere unificar se representarem a mesma interação." });
      }
      ctxPairs.add(pairKey);
      ctxConnected.add(rel.sourceId);
      ctxConnected.add(rel.targetId);
    });

    persons.forEach(function(per) {
      if (!ctxConnected.has(per.id)) {
        warnings.push({ step: "context", title: per.id + " (" + per.name + ") está desconectado no Nível 1", detail: "Verifique se essa pessoa deve ter um relacionamento com o sistema." });
      }
    });
    extSys.forEach(function(sis) {
      if (!ctxConnected.has(sis.id)) {
        warnings.push({ step: "context", title: sis.id + " (" + sis.name + ") está desconectado no Nível 1", detail: "Verifique se falta cadastrar a integração entre o sistema principal e esse sistema externo." });
      }
    });

    // Etapa 4: Nível 2 — Contêineres
    const containers = c4.containers || [];
    const cntRels = c4.containerRelationships || [];

    if (containers.length === 0) {
      errors.push({
        step: "containers",
        title: "Nenhum contêiner cadastrado no Nível 2",
        detail: "Cadastre as aplicações executáveis e bancos de dados que compõem o sistema (ex.: Aplicação Web, API, Banco de Dados)."
      });
    }

    containers.forEach(function(cnt) {
      if (!cnt.name || !cnt.name.trim()) {
        errors.push({ step: "containers", title: cnt.id + " sem nome", detail: "Informe o nome do contêiner." });
      }
      if (!cnt.technology || !cnt.technology.trim()) {
        warnings.push({ step: "containers", title: cnt.id + " (" + (cnt.name || "contêiner") + ") sem tecnologia", detail: "No Nível 2 do C4 Model, identificar a tecnologia principal (ex.: React, Spring Boot, PostgreSQL) é fundamental." });
      }
      if (!(cnt.responsibility && cnt.responsibility.trim()) && !(cnt.description && cnt.description.trim())) {
        warnings.push({ step: "containers", title: cnt.id + " (" + (cnt.name || "contêiner") + ") sem responsabilidade definida", detail: "Explique o que esse contêiner faz dentro do sistema." });
      }
    });

    if (containers.length > 0 && cntRels.length === 0) {
      errors.push({
        step: "containers",
        title: "Nenhum relacionamento cadastrado no Nível 2 (Contêineres)",
        detail: "Conecte os atores, contêineres internos e sistemas externos para mostrar como os dados e chamadas trafegam."
      });
    }

    const cntValidIds = new Set();
    persons.forEach(function(x) { cntValidIds.add(x.id); });
    extSys.forEach(function(x) { cntValidIds.add(x.id); });
    containers.forEach(function(x) { cntValidIds.add(x.id); });

    const cntConnected = new Set();
    const cntPairs = new Set();
    cntRels.forEach(function(rel) {
      if (!existsInIds(rel.sourceId, cntValidIds) || !existsInIds(rel.targetId, cntValidIds)) {
        errors.push({ step: "containers", title: rel.id + " (Nível 2) possui referência inexistente", detail: "Atualize ou remova o relacionamento que aponta para um elemento excluído." });
      }
      if (!rel.description || !rel.description.trim()) {
        errors.push({ step: "containers", title: rel.id + " (Nível 2) sem descrição da comunicação", detail: "Descreva o propósito da comunicação entre esses elementos." });
      }
      if (!rel.protocol || !rel.protocol.trim()) {
        warnings.push({ step: "containers", title: rel.id + " (Nível 2) sem protocolo/tecnologia", detail: "Sugestão: informe o protocolo utilizado (ex.: HTTPS / REST, SQL, WebSocket)." });
      }
      const pairKey = rel.sourceId + "->" + rel.targetId;
      if (cntPairs.has(pairKey)) {
        warnings.push({ step: "containers", title: "Relacionamento duplicado no Nível 2 (" + rel.id + ")", detail: "Há mais de uma ligação com a mesma origem e destino." });
      }
      cntPairs.add(pairKey);
      cntConnected.add(rel.sourceId);
      cntConnected.add(rel.targetId);
    });

    containers.forEach(function(cnt) {
      if (!cntConnected.has(cnt.id)) {
        warnings.push({ step: "containers", title: cnt.id + " (" + cnt.name + ") sem relacionamentos no Nível 2", detail: "Verifique se esse contêiner se comunica com algum ator, outro contêiner ou sistema externo." });
      }
    });

    // Etapa 5: Nível 3 — Componentes
    const components = c4.components || [];
    const cmpRels = c4.componentRelationships || [];
    const containerIds = new Set(containers.map(function(x) { return x.id; }));

    if (components.length === 0) {
      errors.push({
        step: "components",
        title: "Nenhum componente cadastrado no Nível 3",
        detail: "Selecione ao menos um contêiner principal da aplicação (ex.: API ou Front-end) e detalhe seus componentes internos."
      });
    }

    components.forEach(function(cmp) {
      if (!cmp.containerId || !containerIds.has(cmp.containerId)) {
        errors.push({ step: "components", title: cmp.id + " sem contêiner válido associado", detail: "Todo componente precisa pertencer a um contêiner cadastrado no Nível 2." });
      }
      if (!cmp.name || !cmp.name.trim()) {
        errors.push({ step: "components", title: cmp.id + " sem nome", detail: "Informe o nome do componente." });
      }
      if (!(cmp.responsibility && cmp.responsibility.trim()) && !(cmp.description && cmp.description.trim())) {
        warnings.push({ step: "components", title: cmp.id + " (" + (cmp.name || "componente") + ") sem responsabilidade", detail: "Explique o que esse módulo interno faz." });
      }
    });

    const cmpValidIds = new Set();
    persons.forEach(function(x) { cmpValidIds.add(x.id); });
    extSys.forEach(function(x) { cmpValidIds.add(x.id); });
    containers.forEach(function(x) { cmpValidIds.add(x.id); });
    components.forEach(function(x) { cmpValidIds.add(x.id); });

    cmpRels.forEach(function(rel) {
      if (!containerIds.has(rel.containerId)) {
        errors.push({ step: "components", title: rel.id + " (Nível 3) associado a contêiner inexistente", detail: "Remova ou reassocie esse relacionamento." });
      }
      if (!existsInIds(rel.sourceId, cmpValidIds) || !existsInIds(rel.targetId, cmpValidIds)) {
        errors.push({ step: "components", title: rel.id + " (Nível 3) possui referência inexistente", detail: "Atualize a origem/destino do relacionamento." });
      }
      if (!rel.description || !rel.description.trim()) {
        errors.push({ step: "components", title: rel.id + " (Nível 3) sem descrição", detail: "Explique a dependência ou chamada entre esses elementos." });
      }
    });

    if (components.length > 1 && cmpRels.length === 0) {
      warnings.push({
        step: "components",
        title: "Componentes cadastrados sem dependências entre si",
        detail: "Cadastre os relacionamentos no Nível 3 para mostrar como os componentes colaboram e acessam bancos ou sistemas externos."
      });
    }

    // Cálculo de estado por etapa
    function errCount(stepId) {
      return errors.filter(function(e) { return e.step === stepId; }).length;
    }

    const hasPrimaryStyles = Array.isArray(a.primaryStyles) && a.primaryStyles.length > 0;
    const stepStates = {
      project: errCount("project") === 0 ? "done" : "error",
      architecture: errCount("architecture") === 0 ? "done" : (hasPrimaryStyles || a.justification ? "partial" : "pending"),
      context: errCount("context") === 0 ? "done" : (persons.length > 0 || extSys.length > 0 || ctxRels.length > 0 ? "partial" : "pending"),
      containers: errCount("containers") === 0 ? "done" : (containers.length > 0 || cntRels.length > 0 ? "partial" : "pending"),
      components: errCount("components") === 0 ? "done" : (components.length > 0 ? "partial" : "pending"),
      review: errors.length === 0 ? "done" : "partial",
      export: errors.length === 0 ? "done" : "pending"
    };

    const mandatorySteps = ["project", "architecture", "context", "containers", "components"];
    const doneMandatory = mandatorySteps.filter(function(s) { return stepStates[s] === "done"; }).length;
    const progressPct = Math.round((doneMandatory / mandatorySteps.length) * 100);

    return {
      errors: errors,
      warnings: warnings,
      stepStates: stepStates,
      progressPct: progressPct,
      isReadyForExport: errors.length === 0
    };
  }

  return {
    validateModel: validateModel
  };
})();
