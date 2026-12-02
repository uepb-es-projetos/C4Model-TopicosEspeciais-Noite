/* ==========================================================================
   Modelo Centralizado de Dados C4 Model & Integridade Referencial
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.Model = (function() {
  const DEFAULT_REF = "BROWN, Simon. The C4 model for visualising software architecture. Disponível em: https://c4model.com/. Acesso em: " + new Date().getFullYear() + ".";

  function parseMembers(integrantesStr) {
    if (!integrantesStr || typeof integrantesStr !== "string") return [];
    return integrantesStr
      .split(",")
      .map(function(s) { return s.trim(); })
      .filter(Boolean);
  }

  function createEmptyModel(turmaCfg, team) {
    const cfg = turmaCfg || window.TURMA_CONFIG;
    const t = team || {};
    return {
      schemaVersion: window.C4B.Config.SCHEMA_VERSION,
      meta: {
        institution: cfg.institution || "Universidade Estadual da Paraíba — UEPB",
        campus: cfg.campus || "",
        lab: cfg.lab || "Laboratório de Engenharia de Software",
        discipline: cfg.discipline || "",
        disciplineCode: cfg.disciplineCode || "",
        turmaKey: cfg.turmaKey || "",
        turmaLabel: cfg.turmaLabel || "",
        semester: cfg.semester || "2026.2",
        professor: cfg.professor || "",
        teamId: t.id || "",
        isDemo: Boolean(t.isDemo),
        updatedAt: new Date().toISOString()
      },
      project: {
        name: t.name || "",
        teamLabel: t.teamLabel || (t.id ? "Equipe " + t.id : ""),
        po: t.po || "",
        integrantes: Array.isArray(t.integrantes) ? t.integrantes.slice() : parseMembers(t.integrantes),
        description: t.description || "",
        problem: t.problem || "",
        objective: t.objective || "",
        targetAudience: t.targetAudience || "",
        docVersion: "1.0",
        repoUrl: t.repoUrl || t.quadro || t.trello || t.projects || "",
        prototypeUrl: t.prototipo || "",
        references: [DEFAULT_REF]
      },
      architecture: {
        primaryStyles: [],
        otherStyle: "",
        complementaryPatterns: [],
        otherPattern: "",
        justification: "",
        alternativesConsidered: "",
        reasonsNotChosen: "",
        expectedBenefits: "",
        limitations: "",
        developmentImpacts: "",
        technologies: [],
        technicalConstraints: "",
        nonFunctionalRequirements: "",
        adrs: []
      },
      c4: {
        persons: [],
        externalSystems: [],
        contextRelationships: [],
        containers: [],
        containerRelationships: [],
        components: [],
        componentRelationships: [],
        codeElements: [],
        codeRelationships: []
      },
      counters: {
        PES: 0,
        SIS: 0,
        CNT: 0,
        CMP: 0,
        CLS: 0,
        REL: 0,
        ADR: 0
      }
    };
  }

  function nextId(model, prefix) {
    if (!model.counters) model.counters = { PES: 0, SIS: 0, CNT: 0, CMP: 0, CLS: 0, REL: 0, ADR: 0 };
    model.counters[prefix] = (model.counters[prefix] || 0) + 1;
    const num = String(model.counters[prefix]).padStart(3, "0");
    return prefix + num;
  }

  function syncCounters(model) {
    if (!model || !model.c4) return;
    const counters = { PES: 0, SIS: 0, CNT: 0, CMP: 0, CLS: 0, REL: 0, ADR: 0 };
    function scan(list, prefix) {
      if (!Array.isArray(list)) return;
      list.forEach(function(item) {
        if (item && typeof item.id === "string" && item.id.indexOf(prefix) === 0) {
          const n = parseInt(item.id.slice(prefix.length), 10);
          if (!isNaN(n) && n > counters[prefix]) counters[prefix] = n;
        }
      });
    }
    scan(model.c4.persons, "PES");
    scan(model.c4.externalSystems, "SIS");
    scan(model.c4.containers, "CNT");
    scan(model.c4.components, "CMP");
    scan(model.c4.codeElements, "CLS");
    scan(model.c4.contextRelationships, "REL");
    scan(model.c4.containerRelationships, "REL");
    scan(model.c4.componentRelationships, "REL");
    scan(model.c4.codeRelationships, "REL");
    if (model.architecture) scan(model.architecture.adrs, "ADR");
    model.counters = counters;
  }

  function resolveElementLabel(model, id) {
    if (!id) return "(Não definido)";
    if (id === "SYS_MAIN") {
      return (model.project && model.project.name) ? model.project.name + " [Sistema Principal]" : "Sistema Principal";
    }
    const lists = [
      { arr: model.c4.persons, tag: "Pessoa" },
      { arr: model.c4.externalSystems, tag: "Sistema Externo" },
      { arr: model.c4.containers, tag: "Contêiner" },
      { arr: model.c4.components, tag: "Componente" },
      { arr: model.c4.codeElements, tag: "Código" }
    ];
    for (let i = 0; i < lists.length; i++) {
      const found = (lists[i].arr || []).find(function(x) { return x.id === id; });
      if (found) return found.id + " · " + found.name;
    }
    return id + " (Referência ausente)";
  }

  function findElementDependencies(model, elementId) {
    const impacts = {
      components: [],
      codeElements: [],
      contextRelationships: [],
      containerRelationships: [],
      componentRelationships: [],
      codeRelationships: []
    };

    const childComponents = (model.c4.components || []).filter(function(c) { return c.containerId === elementId; });
    impacts.components = childComponents;

    const childCompIds = childComponents.map(function(c) { return c.id; });
    const directCode = (model.c4.codeElements || []).filter(function(cl) {
      return cl.componentId === elementId || childCompIds.indexOf(cl.componentId) !== -1;
    });
    impacts.codeElements = directCode;
    const directCodeIds = directCode.map(function(cl) { return cl.id; });

    impacts.contextRelationships = (model.c4.contextRelationships || []).filter(function(r) {
      return r.sourceId === elementId || r.targetId === elementId;
    });
    impacts.containerRelationships = (model.c4.containerRelationships || []).filter(function(r) {
      return r.sourceId === elementId || r.targetId === elementId;
    });
    impacts.componentRelationships = (model.c4.componentRelationships || []).filter(function(r) {
      return r.containerId === elementId ||
        r.sourceId === elementId ||
        r.targetId === elementId ||
        childCompIds.indexOf(r.sourceId) !== -1 ||
        childCompIds.indexOf(r.targetId) !== -1;
    });
    impacts.codeRelationships = (model.c4.codeRelationships || []).filter(function(r) {
      return r.componentId === elementId ||
        childCompIds.indexOf(r.componentId) !== -1 ||
        r.sourceId === elementId ||
        r.targetId === elementId ||
        directCodeIds.indexOf(r.sourceId) !== -1 ||
        directCodeIds.indexOf(r.targetId) !== -1;
    });

    const totalCount =
      impacts.components.length +
      impacts.codeElements.length +
      impacts.contextRelationships.length +
      impacts.containerRelationships.length +
      impacts.componentRelationships.length +
      impacts.codeRelationships.length;

    return { impacts: impacts, totalCount: totalCount };
  }

  function removeElementCascade(model, collectionKey, elementId) {
    const dep = findElementDependencies(model, elementId).impacts;
    const compIds = dep.components.map(function(c) { return c.id; });
    const codeIds = dep.codeElements.map(function(cl) { return cl.id; });

    if (Array.isArray(model.c4[collectionKey])) {
      model.c4[collectionKey] = model.c4[collectionKey].filter(function(item) { return item.id !== elementId; });
    }
    if (compIds.length > 0) {
      model.c4.components = model.c4.components.filter(function(c) { return compIds.indexOf(c.id) === -1; });
    }
    if (codeIds.length > 0) {
      model.c4.codeElements = model.c4.codeElements.filter(function(cl) { return codeIds.indexOf(cl.id) === -1; });
    }

    const deadIds = [elementId].concat(compIds, codeIds);
    model.c4.contextRelationships = model.c4.contextRelationships.filter(function(r) {
      return deadIds.indexOf(r.sourceId) === -1 && deadIds.indexOf(r.targetId) === -1;
    });
    model.c4.containerRelationships = model.c4.containerRelationships.filter(function(r) {
      return deadIds.indexOf(r.sourceId) === -1 && deadIds.indexOf(r.targetId) === -1;
    });
    model.c4.componentRelationships = model.c4.componentRelationships.filter(function(r) {
      return deadIds.indexOf(r.containerId) === -1 && deadIds.indexOf(r.sourceId) === -1 && deadIds.indexOf(r.targetId) === -1;
    });
    model.c4.codeRelationships = model.c4.codeRelationships.filter(function(r) {
      return deadIds.indexOf(r.componentId) === -1 && deadIds.indexOf(r.sourceId) === -1 && deadIds.indexOf(r.targetId) === -1;
    });
  }

  function normalizeImportedModel(raw, turmaCfg, team) {
    const base = createEmptyModel(turmaCfg, team);
    if (!raw || typeof raw !== "object") return base;

    if (raw.project && typeof raw.project === "object") {
      Object.assign(base.project, raw.project);
      if (!Array.isArray(base.project.integrantes)) base.project.integrantes = parseMembers(raw.project.integrantes);
      if (!Array.isArray(base.project.references) || base.project.references.length === 0) {
        base.project.references = [DEFAULT_REF];
      }
    }
    if (raw.architecture && typeof raw.architecture === "object") {
      Object.assign(base.architecture, raw.architecture);
      if (!Array.isArray(base.architecture.primaryStyles)) base.architecture.primaryStyles = [];
      if (!Array.isArray(base.architecture.complementaryPatterns)) base.architecture.complementaryPatterns = [];
      if (!Array.isArray(base.architecture.technologies)) base.architecture.technologies = [];
      if (!Array.isArray(base.architecture.adrs)) base.architecture.adrs = [];
    }
    if (raw.c4 && typeof raw.c4 === "object") {
      Object.keys(base.c4).forEach(function(k) {
        if (Array.isArray(raw.c4[k])) base.c4[k] = raw.c4[k];
      });
    }
    // Preserva identificação oficial da turma/equipe selecionada (não permite sobrescrever outra equipe)
    base.meta.teamId = team ? team.id : (raw.meta && raw.meta.teamId) || "";
    base.meta.discipline = turmaCfg.discipline;
    base.meta.turmaKey = turmaCfg.turmaKey;
    base.meta.turmaLabel = turmaCfg.turmaLabel;
    base.meta.semester = turmaCfg.semester;
    base.meta.updatedAt = new Date().toISOString();

    syncCounters(base);
    return base;
  }

  return {
    parseMembers: parseMembers,
    createEmptyModel: createEmptyModel,
    nextId: nextId,
    syncCounters: syncCounters,
    resolveElementLabel: resolveElementLabel,
    findElementDependencies: findElementDependencies,
    removeElementCascade: removeElementCascade,
    normalizeImportedModel: normalizeImportedModel
  };
})();
