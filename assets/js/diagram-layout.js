/* ==========================================================================
   Motor de Layout Automático (ELK.js + Geometria Dinâmica C4 & UML)
   Constrói o grafo a partir do modelo centralizado, mede textos para evitar
   cortes/sobreposições e calcula posições hierárquicas com ELK.js.
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.DiagramLayout = (function() {
  function wrapText(text, maxChars, maxLines) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    const rawWords = clean.split(" ");
    const words = [];
    rawWords.forEach(function(w) {
      if (w.length <= maxChars) {
        words.push(w);
      } else {
        for (let k = 0; k < w.length; k += maxChars) {
          words.push(w.slice(k, k + maxChars));
        }
      }
    });

    const lines = [];
    let current = "";

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (!current) {
        current = w;
      } else if ((current + " " + w).length <= maxChars) {
        current += " " + w;
      } else {
        lines.push(current);
        current = w;
        if (maxLines && lines.length >= maxLines - 1) {
          const remaining = [current].concat(words.slice(i + 1)).join(" ");
          current = remaining.length > maxChars ? remaining.slice(0, maxChars - 1) + "…" : remaining;
          lines.push(current);
          return lines;
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function measureC4Box(title, stereotype, bodyText, shapeKindOrPerson, isDb) {
    let kind = "container";
    if (typeof shapeKindOrPerson === "string") {
      kind = shapeKindOrPerson;
    } else if (shapeKindOrPerson === true) {
      kind = "person";
    } else if (isDb === true) {
      kind = "database";
    }

    const titleLines = wrapText(title || "Sem nome", 30, null);
    const stereoLines = stereotype ? wrapText(stereotype, 36, null) : [];
    const descLines = bodyText ? wrapText(bodyText, 38, null) : [];

    const allLines = titleLines.concat(stereoLines, descLines);
    const longest = allLines.reduce(function(m, l) { return Math.max(m, l.length); }, 16);

    let topPad = 14;
    let bottomPad = 14;
    let sidePad = 0;
    let minH = 104;

    if (kind === "person") {
      topPad = 72;
      bottomPad = 16;
      minH = 168;
    } else if (kind === "database") {
      topPad = 36;
      bottomPad = 18;
      minH = 116;
    } else if (kind === "web") {
      topPad = 32;
      bottomPad = 12;
      minH = 112;
    } else if (kind === "desktop") {
      topPad = 30;
      bottomPad = 12;
      minH = 110;
    } else if (kind === "mobile") {
      topPad = 16;
      bottomPad = 16;
      sidePad = 36;
      minH = 114;
    } else if (kind === "storage") {
      topPad = 28;
      bottomPad = 12;
      minH = 110;
    } else if (kind === "service") {
      topPad = 16;
      bottomPad = 16;
      sidePad = 16;
      minH = 108;
    } else if (kind === "component") {
      topPad = 20;
      bottomPad = 14;
      sidePad = 8;
      minH = 106;
    }

    const width = Math.max(215 + sidePad, Math.min(350 + sidePad, longest * 7.4 + 42 + sidePad));
    const textH = titleLines.length * 18.5 + stereoLines.length * 16 + (descLines.length > 0 ? 10 + descLines.length * 16 : 0);
    const rawHeight = topPad + bottomPad + textH + 6;
    const height = Math.max(minH, rawHeight);

    return {
      width: Math.round(width),
      height: Math.round(height),
      topPad: topPad,
      bottomPad: bottomPad,
      sidePad: sidePad,
      textMarginY: Math.round((topPad - bottomPad) / 2),
      titleLines: titleLines,
      stereoLines: stereoLines,
      descLines: descLines
    };
  }

  function measureUmlBox(el) {
    const kindMap = {
      interface: "<<interface>>",
      abstract: "<<abstract>>",
      enum: "<<enumeration>>"
    };
    const stereo = el.stereotype
      ? "<<" + el.stereotype.replace(/[<>]/g, "") + ">>"
      : (kindMap[el.kind] || "");

    const attrLines = (el.attributes || []).map(function(a) {
      return (a.visibility || "+") + " " + (a.name || "attr") + (a.type ? ": " + a.type : "");
    });
    const methodLines = (el.methods || []).map(function(m) {
      return (m.visibility || "+") + " " + (m.name || "metodo") + "(" + (m.params || "") + ")" + (m.returnType ? ": " + m.returnType : "");
    });

    const maxLen = [el.name || "Classe", stereo]
      .concat(attrLines, methodLines)
      .reduce(function(acc, s) { return Math.max(acc, String(s || "").length); }, 16);

    const width = Math.max(210, Math.min(340, maxLen * 7.1 + 32));
    const headerH = stereo ? 46 : 30;
    const attrH = Math.max(24, attrLines.length * 17 + 12);
    const methodH = Math.max(24, methodLines.length * 17 + 12);
    const height = headerH + attrH + methodH;

    return {
      width: Math.round(width),
      height: Math.round(height),
      stereo: stereo,
      attrLines: attrLines,
      methodLines: methodLines,
      headerH: headerH,
      attrH: attrH,
      methodH: methodH
    };
  }

  function formatEdgeLabel(description, protocolOrMult) {
    const descLines = wrapText(description || "", 28, null);
    if (protocolOrMult && String(protocolOrMult).trim()) {
      descLines.push("[" + String(protocolOrMult).trim() + "]");
    }
    return descLines.join("\n");
  }

  function buildDiagramSpec(model, level, options) {
    const opts = options || {};
    const c4 = (model && model.c4) ? model.c4 : {};
    const project = (model && model.project) ? model.project : {};

    const spec = {
      level: level,
      title: "",
      scope: "",
      subtitle: "",
      nodes: [],
      boundaries: [],
      edges: [],
      legend: [],
      emptyReason: null
    };

    const usedTypes = new Set();

    if (level === 1) {
      spec.title = "Nível 1 — Diagrama de Contexto";
      spec.scope = project.name || "Sistema Principal";
      spec.subtitle = "Visão geral do sistema, atores (pessoas) e sistemas externos";

      const persons = c4.persons || [];
      const extSys = c4.externalSystems || [];
      const rels = c4.contextRelationships || [];

      if (!project.name && persons.length === 0 && extSys.length === 0) {
        spec.emptyReason = "Preencha o nome do sistema (Etapa 1) e adicione pessoas/atores no formulário ao lado para gerar automaticamente o Diagrama de Contexto.";
        return spec;
      }

      // Sistema Principal
      const sysDesc = project.description || "Sistema principal em desenvolvimento.";
      const sysMetrics = measureC4Box(project.name || "Sistema Principal", "[Sistema de Software]", sysDesc, "system");
      spec.nodes.push({
        id: "SYS_MAIN",
        kind: "system",
        title: project.name || "Sistema Principal",
        stereotype: "[Sistema de Software]",
        description: sysDesc,
        code: "SYS",
        metrics: sysMetrics
      });
      usedTypes.add("system");

      persons.forEach(function(p) {
        const stereo = p.role ? "[Pessoa · " + p.role + "]" : "[Pessoa]";
        const m = measureC4Box(p.name, stereo, p.description, "person");
        spec.nodes.push({
          id: p.id,
          kind: "person",
          title: p.name,
          stereotype: stereo,
          description: p.description || "",
          code: p.id,
          metrics: m
        });
        usedTypes.add("person");
      });

      extSys.forEach(function(s) {
        const stereo = "[Sistema Externo]";
        const desc = s.purpose ? (s.description ? s.description + " · " + s.purpose : s.purpose) : (s.description || "");
        const m = measureC4Box(s.name, stereo, desc, "external");
        spec.nodes.push({
          id: s.id,
          kind: "external",
          title: s.name,
          stereotype: stereo,
          description: desc,
          code: s.id,
          metrics: m
        });
        usedTypes.add("external");
      });

      const nodeIds = new Set(spec.nodes.map(function(n) { return n.id; }));
      rels.forEach(function(r) {
        if (!nodeIds.has(r.sourceId) || !nodeIds.has(r.targetId)) return;
        spec.edges.push({
          id: r.id,
          source: r.sourceId,
          target: r.targetId,
          label: formatEdgeLabel(r.description, ""),
          rawDescription: r.description || "",
          protocol: "",
          kind: "c4"
        });
      });
      if (spec.edges.length > 0) usedTypes.add("edge");
    } else if (level === 2) {
      spec.title = "Nível 2 — Diagrama de Contêineres";
      spec.scope = project.name || "Sistema Principal";
      spec.subtitle = "Aplicações executáveis, armazenamentos de dados e fronteira do sistema";

      const containers = c4.containers || [];
      const persons = c4.persons || [];
      const extSys = c4.externalSystems || [];
      const rels = c4.containerRelationships || [];

      if (containers.length === 0) {
        spec.emptyReason = "Cadastre ao menos um contêiner (ex.: Aplicação web, API ou Banco de dados) no formulário ao lado para gerar automaticamente o Diagrama de Contêineres.";
        return spec;
      }

      const boundaryId = "BND_SYS";
      spec.boundaries.push({
        id: boundaryId,
        label: (project.name || "Sistema Principal") + " [Sistema de Software]"
      });
      usedTypes.add("boundary");

      containers.forEach(function(cnt) {
        const shapeKind = window.C4B.Utils.resolveContainerKind(cnt.type, cnt.name);
        const tech = cnt.technology ? ": " + cnt.technology : "";
        const stereo = "[" + (cnt.type || "Contêiner") + tech + "]";
        const body = cnt.responsibility || cnt.description || "";
        const m = measureC4Box(cnt.name, stereo, body, shapeKind);
        spec.nodes.push({
          id: cnt.id,
          parent: boundaryId,
          kind: shapeKind,
          title: cnt.name,
          stereotype: stereo,
          description: body,
          code: cnt.id,
          metrics: m
        });
        usedTypes.add(shapeKind);
      });

      // Inclui apenas pessoas e sistemas externos conectados no Nível 2 (ou todos se não houver relacionamentos ainda)
      const referencedIds = new Set();
      rels.forEach(function(r) {
        referencedIds.add(r.sourceId);
        referencedIds.add(r.targetId);
      });
      const includeAllActors = rels.length === 0;

      persons.forEach(function(p) {
        if (!includeAllActors && !referencedIds.has(p.id)) return;
        const stereo = p.role ? "[Pessoa · " + p.role + "]" : "[Pessoa]";
        const m = measureC4Box(p.name, stereo, p.description, "person");
        spec.nodes.push({
          id: p.id,
          kind: "person",
          title: p.name,
          stereotype: stereo,
          description: p.description || "",
          code: p.id,
          metrics: m
        });
        usedTypes.add("person");
      });

      extSys.forEach(function(s) {
        if (!includeAllActors && !referencedIds.has(s.id)) return;
        const stereo = "[Sistema Externo]";
        const desc = s.purpose || s.description || "";
        const m = measureC4Box(s.name, stereo, desc, "external");
        spec.nodes.push({
          id: s.id,
          kind: "external",
          title: s.name,
          stereotype: stereo,
          description: desc,
          code: s.id,
          metrics: m
        });
        usedTypes.add("external");
      });

      const nodeIds = new Set(spec.nodes.map(function(n) { return n.id; }));
      rels.forEach(function(r) {
        if (!nodeIds.has(r.sourceId) || !nodeIds.has(r.targetId)) return;
        spec.edges.push({
          id: r.id,
          source: r.sourceId,
          target: r.targetId,
          label: formatEdgeLabel(r.description, r.protocol),
          rawDescription: r.description || "",
          protocol: r.protocol || "",
          kind: "c4"
        });
      });
      if (spec.edges.length > 0) usedTypes.add("edge");
    } else if (level === 3) {
      const containers = c4.containers || [];
      const targetContainer = containers.find(function(c) { return c.id === opts.containerId; }) || containers[0];

      spec.title = "Nível 3 — Diagrama de Componentes";
      spec.scope = targetContainer ? targetContainer.name : "Selecione um contêiner";
      spec.subtitle = "Organização interna do contêiner selecionado e suas dependências";

      if (!targetContainer) {
        spec.emptyReason = "Cadastre primeiro os contêineres na Etapa 4 (Nível 2) para poder detalhar seus componentes internos.";
        return spec;
      }

      const components = (c4.components || []).filter(function(cmp) { return cmp.containerId === targetContainer.id; });
      if (components.length === 0) {
        spec.emptyReason = "Nenhum componente cadastrado para \"" + targetContainer.name + "\". Adicione componentes internos no formulário ao lado.";
        return spec;
      }

      const boundaryId = "BND_CNT_" + targetContainer.id;
      const cntTech = targetContainer.technology ? ": " + targetContainer.technology : "";
      spec.boundaries.push({
        id: boundaryId,
        label: targetContainer.name + " [Contêiner" + cntTech + "]"
      });
      usedTypes.add("boundary");

      components.forEach(function(cmp) {
        const tech = cmp.technology ? ": " + cmp.technology : "";
        const stereo = "[Componente · " + (cmp.type || "Módulo") + tech + "]";
        const body = cmp.responsibility || cmp.description || "";
        const m = measureC4Box(cmp.name, stereo, body, "component");
        spec.nodes.push({
          id: cmp.id,
          parent: boundaryId,
          kind: "component",
          title: cmp.name,
          stereotype: stereo,
          description: body,
          code: cmp.id,
          metrics: m
        });
        usedTypes.add("component");
      });

      const rels = (c4.componentRelationships || []).filter(function(r) { return r.containerId === targetContainer.id; });
      const referencedExt = new Set();
      rels.forEach(function(r) {
        referencedExt.add(r.sourceId);
        referencedExt.add(r.targetId);
      });

      (c4.persons || []).forEach(function(p) {
        if (!referencedExt.has(p.id)) return;
        const stereo = p.role ? "[Pessoa · " + p.role + "]" : "[Pessoa]";
        spec.nodes.push({
          id: p.id, kind: "person", title: p.name, stereotype: stereo,
          description: p.description || "", code: p.id,
          metrics: measureC4Box(p.name, stereo, p.description, "person")
        });
        usedTypes.add("person");
      });

      (c4.externalSystems || []).forEach(function(s) {
        if (!referencedExt.has(s.id)) return;
        spec.nodes.push({
          id: s.id, kind: "external", title: s.name, stereotype: "[Sistema Externo]",
          description: s.purpose || s.description || "", code: s.id,
          metrics: measureC4Box(s.name, "[Sistema Externo]", s.purpose || s.description, "external")
        });
        usedTypes.add("external");
      });

      containers.forEach(function(cnt) {
        if (cnt.id === targetContainer.id || !referencedExt.has(cnt.id)) return;
        const shapeKind = window.C4B.Utils.resolveContainerKind(cnt.type, cnt.name);
        const tech = cnt.technology ? ": " + cnt.technology : "";
        const stereo = "[" + (cnt.type || "Contêiner") + tech + "]";
        spec.nodes.push({
          id: cnt.id, kind: shapeKind, title: cnt.name, stereotype: stereo,
          description: cnt.responsibility || cnt.description || "", code: cnt.id,
          metrics: measureC4Box(cnt.name, stereo, cnt.responsibility || cnt.description, shapeKind)
        });
        usedTypes.add(shapeKind);
      });

      const nodeIds = new Set(spec.nodes.map(function(n) { return n.id; }));
      rels.forEach(function(r) {
        if (!nodeIds.has(r.sourceId) || !nodeIds.has(r.targetId)) return;
        spec.edges.push({
          id: r.id,
          source: r.sourceId,
          target: r.targetId,
          label: formatEdgeLabel(r.description, r.protocol),
          rawDescription: r.description || "",
          protocol: r.protocol || "",
          kind: "c4"
        });
      });
      if (spec.edges.length > 0) usedTypes.add("edge");
    } else if (level === 4) {
      const components = c4.components || [];
      const targetComp = components.find(function(c) { return c.id === opts.componentId; }) || components[0];

      spec.title = "Nível 4 — Diagrama de Código (UML)";
      spec.scope = targetComp ? targetComp.name : "Opcional";
      spec.subtitle = "Classes, interfaces, atributos, métodos e relacionamentos UML";

      if (!targetComp) {
        spec.emptyReason = "Etapa opcional. Para utilizá-la, cadastre componentes no Nível 3 primeiro e selecione um componente para detalhar suas classes.";
        return spec;
      }

      const codeEls = (c4.codeElements || []).filter(function(cl) { return cl.componentId === targetComp.id; });
      if (codeEls.length === 0) {
        spec.emptyReason = "Etapa opcional. Nenhuma classe ou interface cadastrada para \"" + targetComp.name + "\". Você pode pular esta etapa ou adicionar elementos UML ao lado.";
        return spec;
      }

      codeEls.forEach(function(cl) {
        const m = measureUmlBox(cl);
        spec.nodes.push({
          id: cl.id,
          kind: "umlClass",
          umlKind: cl.kind || "class",
          title: cl.name,
          stereotype: m.stereo,
          description: cl.responsibility || "",
          attributes: cl.attributes || [],
          methods: cl.methods || [],
          code: cl.id,
          metrics: m
        });
      });
      usedTypes.add("umlClass");

      const codeIds = new Set(codeEls.map(function(c) { return c.id; }));
      (c4.codeRelationships || []).forEach(function(r) {
        if (r.componentId !== targetComp.id) return;
        if (!codeIds.has(r.sourceId) || !codeIds.has(r.targetId)) return;
        spec.edges.push({
          id: r.id,
          source: r.sourceId,
          target: r.targetId,
          label: formatEdgeLabel(r.description, r.multiplicity),
          rawDescription: r.description || "",
          protocol: r.multiplicity || "",
          kind: "uml",
          relationType: r.relationType || "association"
        });
      });
      if (spec.edges.length > 0) usedTypes.add("umlEdge");
    }

    // Legenda automática apenas com os elementos presentes
    const legendCatalog = {
      person: { label: "Pessoa / Ator", shape: "person", color: "#08427B", border: "#052E56" },
      system: { label: "Sistema Principal", shape: "box", color: "#1168BD", border: "#0B4884" },
      web: { label: "Aplicação Web", shape: "web", color: "#438DD5", border: "#2E6295" },
      mobile: { label: "Aplicação Mobile", shape: "mobile", color: "#438DD5", border: "#2E6295" },
      desktop: { label: "Aplicação Desktop", shape: "desktop", color: "#438DD5", border: "#2E6295" },
      container: { label: "API / Back-end", shape: "box", color: "#438DD5", border: "#2E6295" },
      service: { label: "Serviço / Worker", shape: "service", color: "#438DD5", border: "#2E6295" },
      database: { label: "Banco de Dados", shape: "database", color: "#438DD5", border: "#2E6295" },
      storage: { label: "Armazenamento", shape: "storage", color: "#438DD5", border: "#2E6295" },
      component: { label: "Componente Interno", shape: "component", color: "#85BBF0", border: "#5B9BD5" },
      external: { label: "Sistema Externo", shape: "box", color: "#8E98A2", border: "#646E78" },
      boundary: { label: "Limite do Sistema", isDashed: true },
      edge: { label: "Relacionamento / Fluxo", isLine: true },
      umlClass: { label: "Classe / Interface UML", color: "#EFF6FF", border: "#1E40AF" },
      umlEdge: { label: "Relação UML", isLine: true }
    };
    Object.keys(legendCatalog).forEach(function(k) {
      if (usedTypes.has(k)) spec.legend.push(legendCatalog[k]);
    });

    return spec;
  }

  function fallbackLayout(spec, direction) {
    const isHoriz = direction === "RIGHT";
    const positions = {};
    // Agrupa por tipo para posicionamento em camadas determinístico
    const orderRank = {
      person: 0, system: 1,
      web: 1, mobile: 1, desktop: 1, container: 1, service: 1,
      component: 2, database: 2, storage: 2,
      external: 3, umlClass: 1
    };
    const layers = {};
    spec.nodes.forEach(function(n) {
      const rank = orderRank[n.kind] !== undefined ? orderRank[n.kind] : 1;
      if (!layers[rank]) layers[rank] = [];
      layers[rank].push(n);
    });
    let primaryOffset = 60;
    Object.keys(layers).sort().forEach(function(rk) {
      const row = layers[rk];
      let secondaryOffset = 60;
      let maxPrimary = 0;
      row.forEach(function(n) {
        const w = n.metrics.width;
        const h = n.metrics.height;
        if (isHoriz) {
          positions[n.id] = { x: primaryOffset + w / 2, y: secondaryOffset + h / 2 };
          secondaryOffset += h + 56;
          maxPrimary = Math.max(maxPrimary, w);
        } else {
          positions[n.id] = { x: secondaryOffset + w / 2, y: primaryOffset + h / 2 };
          secondaryOffset += w + 56;
          maxPrimary = Math.max(maxPrimary, h);
        }
      });
      primaryOffset += maxPrimary + 88;
    });
    return positions;
  }

  async function computeElkLayout(spec, direction) {
    if (!spec || spec.nodes.length === 0) return {};
    if (typeof window.ELK !== "function") {
      return fallbackLayout(spec, direction);
    }

    const elk = new window.ELK();
    const dir = direction === "RIGHT" ? "RIGHT" : "DOWN";
    const childrenMap = {};

    spec.boundaries.forEach(function(b) {
      childrenMap[b.id] = {
        id: b.id,
        layoutOptions: {
          "elk.padding": "[top=36,left=40,bottom=56,right=40]",
          "elk.algorithm": "layered",
          "elk.direction": dir,
          "elk.spacing.nodeNode": "60",
          "elk.layered.spacing.nodeNodeBetweenLayers": "116",
          "elk.spacing.edgeNode": "52"
        },
        children: []
      };
    });

    const rootChildren = [];
    Object.keys(childrenMap).forEach(function(bid) {
      rootChildren.push(childrenMap[bid]);
    });

    spec.nodes.forEach(function(n) {
      const elkNode = {
        id: n.id,
        width: n.metrics.width,
        height: n.metrics.height
      };
      if (n.parent && childrenMap[n.parent]) {
        childrenMap[n.parent].children.push(elkNode);
      } else {
        rootChildren.push(elkNode);
      }
    });

    const elkGraph = {
      id: "root",
      layoutOptions: {
        "elk.algorithm": "layered",
        "elk.direction": dir,
        "elk.hierarchyHandling": "INCLUDE_CHILDREN",
        "elk.edgeRouting": "POLYLINE",
        "elk.spacing.nodeNode": "64",
        "elk.layered.spacing.nodeNodeBetweenLayers": "124",
        "elk.spacing.edgeNode": "44",
        "elk.spacing.edgeEdge": "30",
        "elk.layered.crossingMinimization.strategy": "LAYER_SWEEP",
        "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX"
      },
      children: rootChildren,
      edges: spec.edges.map(function(e) {
        return {
          id: e.id,
          sources: [e.source],
          targets: [e.target]
        };
      })
    };

    try {
      const laidOut = await elk.layout(elkGraph);
      const positions = {};

      function collect(node, offsetX, offsetY) {
        const absX = (node.x || 0) + offsetX;
        const absY = (node.y || 0) + offsetY;
        if (node.children && node.children.length > 0) {
          positions[node.id] = {
            x: absX + (node.width || 0) / 2,
            y: absY + (node.height || 0) / 2,
            topLeftX: absX,
            topLeftY: absY,
            width: node.width || 0,
            height: node.height || 0,
            isBoundary: true
          };
          node.children.forEach(function(ch) {
            collect(ch, absX, absY);
          });
        } else if (node.id !== "root") {
          positions[node.id] = {
            x: absX + (node.width || 0) / 2,
            y: absY + (node.height || 0) / 2,
            width: node.width || 0,
            height: node.height || 0
          };
        }
      }

      if (laidOut && laidOut.children) {
        laidOut.children.forEach(function(ch) {
          collect(ch, 0, 0);
        });
      }
      return positions;
    } catch (err) {
      console.warn("Falha no layout ELK, utilizando layout de contingência:", err);
      return fallbackLayout(spec, direction);
    }
  }

  return {
    wrapText: wrapText,
    buildDiagramSpec: buildDiagramSpec,
    computeElkLayout: computeElkLayout
  };
})();
