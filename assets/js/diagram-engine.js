/* ==========================================================================
   Motor de Renderização C4 & Exportação Vetorial/Imagem (Cytoscape + SVG/PNG)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.DiagramEngine = (function() {
  let cy = null;
  let currentSpec = null;
  let currentPositions = {};
  let currentDirection = "DOWN";
  let currentModel = null;

  function xmlEscape(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function buildNodeShapeInnerSvg(kind, w, h, palette) {
    const bg = palette.bg;
    const border = palette.border;

    if (kind === "person") {
      const cx = w / 2;
      return (
        '<rect x="0.5" y="52" width="' + (w - 1) + '" height="' + (h - 53) + '" rx="32" ry="32" fill="' + border + '"/>' +
        '<circle cx="' + cx + '" cy="32" r="31" fill="' + border + '"/>' +
        '<rect x="2.5" y="54" width="' + (w - 5) + '" height="' + (h - 57) + '" rx="30" ry="30" fill="' + bg + '"/>' +
        '<circle cx="' + cx + '" cy="32" r="29" fill="' + bg + '"/>'
      );
    }

    if (kind === "database") {
      const ry = 14;
      const rx = (w - 2) / 2;
      const bodyH = Math.max(20, h - ry * 2 - 2);
      return (
        '<path d="M 1 ' + (1 + ry) + ' A ' + rx + ' ' + ry + ' 0 0 1 ' + (w - 1) + ' ' + (1 + ry) + ' L ' + (w - 1) + ' ' + (1 + ry + bodyH) + ' A ' + rx + ' ' + ry + ' 0 0 1 1 ' + (1 + ry + bodyH) + ' Z" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>' +
        '<ellipse cx="' + (w / 2) + '" cy="' + (1 + ry) + '" rx="' + rx + '" ry="' + ry + '" fill="#5AA2E6" stroke="' + border + '" stroke-width="1.8"/>'
      );
    }

    if (kind === "web") {
      const barW = Math.max(40, w - 60);
      return (
        '<rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="6" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>' +
        '<path d="M 2 7 Q 2 2 7 2 L ' + (w - 7) + ' 2 Q ' + (w - 2) + ' 2 ' + (w - 2) + ' 7 L ' + (w - 2) + ' 23 L 2 23 Z" fill="#2F74BA"/>' +
        '<line x1="2" y1="23" x2="' + (w - 2) + '" y2="23" stroke="' + border + '" stroke-width="1.5"/>' +
        '<circle cx="14" cy="12.5" r="3" fill="#FFFFFF" fill-opacity="0.78"/>' +
        '<circle cx="24" cy="12.5" r="3" fill="#FFFFFF" fill-opacity="0.78"/>' +
        '<circle cx="34" cy="12.5" r="3" fill="#FFFFFF" fill-opacity="0.78"/>' +
        '<rect x="46" y="7.5" width="' + barW + '" height="10" rx="5" fill="#FFFFFF" fill-opacity="0.28"/>'
      );
    }

    if (kind === "mobile") {
      return (
        '<rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="15" fill="#234F7D" stroke="#18395B" stroke-width="2"/>' +
        '<rect x="16" y="7" width="' + (w - 36) + '" height="' + (h - 14) + '" rx="4" fill="' + bg + '" stroke="' + border + '" stroke-width="1.2"/>' +
        '<rect x="7" y="' + (h / 2 - 12) + '" width="3.5" height="24" rx="1.75" fill="#BFDBFE" fill-opacity="0.9"/>' +
        '<circle cx="' + (w - 10) + '" cy="' + (h / 2) + '" r="5.5" fill="none" stroke="#BFDBFE" stroke-width="1.6"/>'
      );
    }

    if (kind === "desktop") {
      return (
        '<rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="4" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>' +
        '<rect x="2" y="2" width="' + (w - 4) + '" height="19" rx="2" fill="#2F74BA"/>' +
        '<line x1="2" y1="21" x2="' + (w - 2) + '" y2="21" stroke="' + border + '" stroke-width="1.4"/>' +
        '<line x1="' + (w - 42) + '" y1="13" x2="' + (w - 35) + '" y2="13" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.85"/>' +
        '<rect x="' + (w - 30) + '" y="8" width="7" height="7" fill="none" stroke="#FFFFFF" stroke-width="1.3" stroke-opacity="0.85"/>' +
        '<line x1="' + (w - 17) + '" y1="8" x2="' + (w - 10) + '" y2="15" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.85"/>' +
        '<line x1="' + (w - 10) + '" y1="8" x2="' + (w - 17) + '" y2="15" stroke="#FFFFFF" stroke-width="1.5" stroke-opacity="0.85"/>'
      );
    }

    if (kind === "storage") {
      const tab1 = Math.min(92, Math.round(w * 0.36));
      const tab2 = Math.min(104, Math.round(w * 0.42));
      return (
        '<path d="M 2 14 L 2 7 Q 2 2 7 2 L ' + tab1 + ' 2 Q ' + (tab1 + 6) + ' 2 ' + tab2 + ' 9 L ' + (tab2 + 6) + ' 14 L ' + (w - 7) + ' 14 Q ' + (w - 2) + ' 14 ' + (w - 2) + ' 19 L ' + (w - 2) + ' ' + (h - 7) + ' Q ' + (w - 2) + ' ' + (h - 2) + ' ' + (w - 7) + ' ' + (h - 2) + ' L 7 ' + (h - 2) + ' Q 2 ' + (h - 2) + ' 2 ' + (h - 7) + ' Z" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>' +
        '<line x1="2" y1="19" x2="' + (w - 2) + '" y2="19" stroke="' + border + '" stroke-width="1.2" stroke-opacity="0.65"/>'
      );
    }

    if (kind === "service") {
      const c = 12;
      const pts = [
        (1 + c) + ",1",
        (w - 1 - c) + ",1",
        (w - 1) + "," + (1 + c),
        (w - 1) + "," + (h - 1 - c),
        (w - 1 - c) + "," + (h - 1),
        (1 + c) + "," + (h - 1),
        "1," + (h - 1 - c),
        "1," + (1 + c)
      ].join(" ");
      return '<polygon points="' + pts + '" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>';
    }

    if (kind === "component") {
      return (
        '<rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="5" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>' +
        '<rect x="' + (w - 21) + '" y="7" width="13" height="15" rx="1.5" fill="' + bg + '" stroke="' + border + '" stroke-width="1.3"/>' +
        '<rect x="' + (w - 24) + '" y="10" width="6" height="3" fill="' + bg + '" stroke="' + border + '" stroke-width="1.2"/>' +
        '<rect x="' + (w - 24) + '" y="16" width="6" height="3" fill="' + bg + '" stroke="' + border + '" stroke-width="1.2"/>'
      );
    }

    return '<rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="5" fill="' + bg + '" stroke="' + border + '" stroke-width="2"/>';
  }

  function buildNodeShapeDataUri(kind, w, h, palette) {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      buildNodeShapeInnerSvg(kind, w, h, palette) +
      '</svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function buildLegendSymbolSvg(item, x, y) {
    if (item.isLine) {
      return '<line x1="' + x + '" y1="' + (y + 7) + '" x2="' + (x + 15) + '" y2="' + (y + 7) + '" stroke="#475569" stroke-width="2" stroke-dasharray="4 3"/>';
    }
    if (item.isDashed) {
      return '<rect x="' + x + '" y="' + y + '" width="14" height="14" rx="2" fill="none" stroke="#64748B" stroke-width="1.5" stroke-dasharray="3 2"/>';
    }
    const c = item.color || "#438DD5";
    const b = item.border || c;
    if (item.shape === "person") {
      return '<circle cx="' + (x + 7) + '" cy="' + (y + 4) + '" r="3" fill="' + c + '"/>' +
        '<rect x="' + (x + 1.5) + '" y="' + (y + 7) + '" width="11" height="6.5" rx="3" fill="' + c + '"/>';
    }
    if (item.shape === "database") {
      return '<rect x="' + (x + 1) + '" y="' + (y + 2.5) + '" width="12" height="10.5" rx="3" fill="' + c + '" stroke="' + b + '" stroke-width="1"/>' +
        '<ellipse cx="' + (x + 7) + '" cy="' + (y + 3) + '" rx="6" ry="2.2" fill="#5AA2E6" stroke="' + b + '" stroke-width="0.9"/>';
    }
    if (item.shape === "web" || item.shape === "desktop") {
      return '<rect x="' + x + '" y="' + (y + 1) + '" width="14" height="12" rx="2" fill="' + c + '" stroke="' + b + '" stroke-width="1"/>' +
        '<rect x="' + (x + 0.5) + '" y="' + (y + 1.5) + '" width="13" height="3.5" fill="#2F74BA"/>';
    }
    if (item.shape === "mobile") {
      return '<rect x="' + x + '" y="' + (y + 1.5) + '" width="14" height="11" rx="3" fill="#234F7D" stroke="#18395B" stroke-width="1"/>' +
        '<rect x="' + (x + 2.5) + '" y="' + (y + 3) + '" width="8.5" height="8" rx="1" fill="' + c + '"/>';
    }
    if (item.shape === "storage") {
      return '<path d="M ' + x + ' ' + (y + 4) + ' L ' + x + ' ' + (y + 2) + ' L ' + (x + 6) + ' ' + (y + 2) + ' L ' + (x + 8) + ' ' + (y + 4) + ' L ' + (x + 14) + ' ' + (y + 4) + ' L ' + (x + 14) + ' ' + (y + 13) + ' L ' + x + ' ' + (y + 13) + ' Z" fill="' + c + '" stroke="' + b + '" stroke-width="1"/>';
    }
    if (item.shape === "service") {
      return '<polygon points="' + (x + 3) + ',' + (y + 1) + ' ' + (x + 11) + ',' + (y + 1) + ' ' + (x + 14) + ',' + (y + 4) + ' ' + (x + 14) + ',' + (y + 10) + ' ' + (x + 11) + ',' + (y + 13) + ' ' + (x + 3) + ',' + (y + 13) + ' ' + x + ',' + (y + 10) + ' ' + x + ',' + (y + 4) + '" fill="' + c + '" stroke="' + b + '" stroke-width="1"/>';
    }
    return '<rect x="' + x + '" y="' + y + '" width="14" height="14" rx="2" fill="' + c + '" stroke="' + b + '" stroke-width="1"/>';
  }

  function buildUmlCardSvgString(node, x, y) {
    const m = node.metrics;
    const w = m.width;
    const h = m.height;
    const parts = [];
    parts.push('<g transform="translate(' + x + ',' + y + ')">');
    parts.push('<rect x="0" y="0" width="' + w + '" height="' + h + '" rx="4" fill="#FFFFFF" stroke="#1E40AF" stroke-width="1.8"/>');
    parts.push('<rect x="0" y="0" width="' + w + '" height="' + m.headerH + '" rx="4" fill="#EFF6FF" stroke="#1E40AF" stroke-width="1.5"/>');
    parts.push('<line x1="0" y1="' + m.headerH + '" x2="' + w + '" y2="' + m.headerH + '" stroke="#1E40AF" stroke-width="1.4"/>');

    if (m.stereo) {
      parts.push('<text x="' + (w / 2) + '" y="16" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" fill="#334155">' + xmlEscape(m.stereo) + '</text>');
      parts.push('<text x="' + (w / 2) + '" y="34" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#0F172A">' + xmlEscape(node.title) + '</text>');
    } else {
      parts.push('<text x="' + (w / 2) + '" y="20" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="#0F172A">' + xmlEscape(node.title) + '</text>');
    }

    const attrY0 = m.headerH;
    const sepY = attrY0 + m.attrH;
    parts.push('<line x1="0" y1="' + sepY + '" x2="' + w + '" y2="' + sepY + '" stroke="#CBD5E1" stroke-width="1.2"/>');

    if (m.attrLines.length === 0) {
      parts.push('<text x="10" y="' + (attrY0 + 16) + '" font-family="Consolas, monospace" font-size="10.5" fill="#94A3B8">(sem atributos)</text>');
    } else {
      m.attrLines.forEach(function(line, idx) {
        parts.push('<text x="10" y="' + (attrY0 + 16 + idx * 17) + '" font-family="Consolas, monospace" font-size="11" fill="#1E293B">' + xmlEscape(line) + '</text>');
      });
    }

    if (m.methodLines.length === 0) {
      parts.push('<text x="10" y="' + (sepY + 16) + '" font-family="Consolas, monospace" font-size="10.5" fill="#94A3B8">(sem métodos)</text>');
    } else {
      m.methodLines.forEach(function(line, idx) {
        parts.push('<text x="10" y="' + (sepY + 16 + idx * 17) + '" font-family="Consolas, monospace" font-size="11" fill="#1E293B">' + xmlEscape(line) + '</text>');
      });
    }
    parts.push("</g>");
    return parts.join("");
  }

  function buildUmlCardDataUri(node) {
    const m = node.metrics;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + m.width + '" height="' + m.height + '" viewBox="0 0 ' + m.width + ' ' + m.height + '">' +
      buildUmlCardSvgString(node, 0, 0) +
      '</svg>';
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function buildNodeLabel(node) {
    const m = node.metrics;
    const lines = [];
    m.titleLines.forEach(function(l) { lines.push(l); });
    m.stereoLines.forEach(function(l) { lines.push(l); });
    if (m.descLines.length > 0) {
      lines.push("");
      m.descLines.forEach(function(l) { lines.push(l); });
    }
    return lines.join("\n");
  }

  function getStylesheet() {
    const colors = window.C4B.Config.C4_COLORS;

    return [
      {
        selector: "node.c4-boundary",
        style: {
          "shape": "round-rectangle",
          "background-color": colors.boundary.bg,
          "background-opacity": 0.28,
          "border-color": colors.boundary.border,
          "border-width": 1.8,
          "border-style": "dashed",
          "label": "data(label)",
          "text-valign": "bottom",
          "text-halign": "center",
          "text-wrap": "wrap",
          "text-max-width": "320px",
          "text-margin-y": -20,
          "font-size": 12,
          "font-weight": "bold",
          "color": colors.boundary.text,
          "padding": "44px"
        }
      },
      {
        selector: "node.c4-shaped",
        style: {
          "shape": "rectangle",
          "width": "data(w)",
          "height": "data(h)",
          "background-color": "#FFFFFF",
          "background-opacity": 0,
          "border-width": 0,
          "background-image": "data(shapeUri)",
          "background-image-opacity": 1,
          "background-fit": "contain",
          "background-clip": "none",
          "label": "data(label)",
          "color": "data(textColor)",
          "text-wrap": "wrap",
          "text-max-width": "data(tw)",
          "text-valign": "center",
          "text-halign": "center",
          "text-margin-x": "data(textMarginX)",
          "text-margin-y": "data(textMarginY)",
          "font-size": 12,
          "line-height": 1.3
        }
      },
      {
        selector: "node.c4-umlClass",
        style: {
          "shape": "rectangle",
          "width": "data(w)",
          "height": "data(h)",
          "background-color": "#FFFFFF",
          "background-image": "data(umlUri)",
          "background-fit": "contain",
          "border-width": 0,
          "label": ""
        }
      },
      {
        selector: "edge.edge-c4",
        style: {
          "z-index": 20,
          "curve-style": "bezier",
          "control-point-step-size": 46,
          "width": 1.8,
          "line-color": colors.edge.line,
          "line-style": "dashed",
          "line-dash-pattern": [6, 4],
          "target-arrow-color": colors.edge.line,
          "target-arrow-shape": "triangle",
          "arrow-scale": 1.15,
          "label": "data(label)",
          "font-size": 11,
          "color": colors.edge.text,
          "text-wrap": "wrap",
          "text-max-width": "165px",
          "text-background-color": "#FFFFFF",
          "text-background-opacity": 0.92,
          "text-background-padding": "4px",
          "text-border-color": "#E2E8F0",
          "text-border-width": 1,
          "text-border-opacity": 0.9
        }
      },
      {
        selector: "edge.edge-uml",
        style: {
          "curve-style": "bezier",
          "control-point-step-size": 46,
          "width": 1.8,
          "line-color": "#1E3A8A",
          "target-arrow-color": "#1E3A8A",
          "source-arrow-color": "#1E3A8A",
          "label": "data(label)",
          "font-size": 11,
          "color": "#0F172A",
          "text-wrap": "wrap",
          "text-max-width": "150px",
          "text-background-color": "#FFFFFF",
          "text-background-opacity": 0.94,
          "text-background-padding": "3px"
        }
      },
      {
        selector: "edge.uml-association",
        style: { "line-style": "solid", "target-arrow-shape": "vee" }
      },
      {
        selector: "edge.uml-dependency",
        style: { "line-style": "dashed", "target-arrow-shape": "vee" }
      },
      {
        selector: "edge.uml-inheritance",
        style: { "line-style": "solid", "target-arrow-shape": "triangle", "target-arrow-fill": "hollow", "arrow-scale": 1.35 }
      },
      {
        selector: "edge.uml-implementation",
        style: { "line-style": "dashed", "target-arrow-shape": "triangle", "target-arrow-fill": "hollow", "arrow-scale": 1.35 }
      },
      {
        selector: "edge.uml-aggregation",
        style: { "line-style": "solid", "source-arrow-shape": "diamond", "source-arrow-fill": "hollow", "arrow-scale": 1.3, "target-arrow-shape": "none" }
      },
      {
        selector: "edge.uml-composition",
        style: { "line-style": "solid", "source-arrow-shape": "diamond", "source-arrow-fill": "filled", "arrow-scale": 1.3, "target-arrow-shape": "none" }
      },
      {
        selector: "node:selected",
        style: {
          "border-color": "#9E1B22",
          "border-width": 3
        }
      }
    ];
  }

  function renderLegend(legendList) {
    const container = document.getElementById("diagram-legend");
    if (!container) return;
    container.textContent = "";

    if (!legendList || legendList.length === 0) {
      container.classList.add("is-hidden");
      return;
    }
    container.classList.remove("is-hidden");

    const title = document.createElement("span");
    title.className = "legend-title";
    title.textContent = "Legenda:";
    container.appendChild(title);

    legendList.forEach(function(item) {
      const span = document.createElement("span");
      span.className = "legend-item";

      const swatchImg = document.createElement("img");
      swatchImg.className = "legend-icon";
      swatchImg.alt = "";
      swatchImg.width = 16;
      swatchImg.height = 14;
      const miniSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="14" viewBox="0 0 16 14">' + buildLegendSymbolSvg(item, 0, 0) + '</svg>';
      swatchImg.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(miniSvg);

      const txt = document.createElement("span");
      txt.textContent = item.label;

      span.appendChild(swatchImg);
      span.appendChild(txt);
      container.appendChild(span);
    });
  }

  function showNodeInspector(nodeData) {
    const el = document.getElementById("diagram-node-inspector");
    if (!el) return;
    if (!nodeData) {
      el.classList.add("is-hidden");
      el.textContent = "";
      return;
    }
    el.classList.remove("is-hidden");
    el.textContent = "";

    const head = document.createElement("div");
    head.className = "inspector-head";
    const strong = document.createElement("strong");
    strong.textContent = (nodeData.code ? nodeData.code + " · " : "") + nodeData.title;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "btn-inline";
    closeBtn.textContent = "Fechar";
    closeBtn.onclick = function() { showNodeInspector(null); };
    head.appendChild(strong);
    head.appendChild(closeBtn);

    const stereo = document.createElement("div");
    stereo.style.color = "#475569";
    stereo.style.fontWeight = "600";
    stereo.textContent = nodeData.stereotype || "";

    const desc = document.createElement("div");
    desc.style.marginTop = "4px";
    desc.textContent = nodeData.description || "Sem descrição adicional.";

    el.appendChild(head);
    if (nodeData.stereotype) el.appendChild(stereo);
    el.appendChild(desc);
  }

  async function renderDiagram(model, level, options) {
    currentModel = model;
    const spec = window.C4B.DiagramLayout.buildDiagramSpec(model, level, options);
    currentSpec = spec;

    const titleEl = document.getElementById("diagram-title");
    const subEl = document.getElementById("diagram-subtitle");
    const emptyEl = document.getElementById("diagram-empty-state");
    const wrapEl = document.getElementById("diagram-canvas-wrap");
    const cyEl = document.getElementById("cy-canvas");

    if (titleEl) titleEl.textContent = spec.title + (spec.scope ? " — " + spec.scope : "");
    if (subEl) subEl.textContent = spec.subtitle;

    showNodeInspector(null);
    renderLegend(spec.legend);

    if (spec.emptyReason) {
      if (cy) {
        cy.elements().remove();
      }
      if (wrapEl) wrapEl.classList.add("is-empty");
      if (emptyEl) {
        emptyEl.classList.remove("is-hidden");
        emptyEl.textContent = "";
        const st = document.createElement("strong");
        st.textContent = "Diagrama aguardando dados";
        const p = document.createElement("p");
        p.textContent = spec.emptyReason;
        emptyEl.appendChild(st);
        emptyEl.appendChild(p);
      }
      return spec;
    }

    if (wrapEl) wrapEl.classList.remove("is-empty");
    if (emptyEl) emptyEl.classList.add("is-hidden");

    const positions = await window.C4B.DiagramLayout.computeElkLayout(spec, currentDirection);
    currentPositions = positions;

    const elements = [];
    spec.boundaries.forEach(function(b) {
      elements.push({
        group: "nodes",
        data: { id: b.id, label: b.label },
        classes: "c4-boundary"
      });
    });

    const colors = window.C4B.Config.C4_COLORS;
    spec.nodes.forEach(function(n) {
      const pos = positions[n.id] || { x: 150, y: 150 };
      const sidePad = n.metrics.sidePad || 0;
      const dataObj = {
        id: n.id,
        label: n.kind === "umlClass" ? "" : buildNodeLabel(n),
        w: n.metrics.width,
        h: n.metrics.height,
        tw: n.metrics.width - 18 - sidePad,
        rawNode: n
      };
      if (n.parent) dataObj.parent = n.parent;
      if (n.kind === "umlClass") {
        dataObj.umlUri = buildUmlCardDataUri(n);
      } else {
        const palette = colors[n.kind] || colors.container;
        dataObj.shapeUri = buildNodeShapeDataUri(n.kind, n.metrics.width, n.metrics.height, palette);
        dataObj.textColor = palette.text;
        dataObj.textMarginY = n.metrics.textMarginY || 0;
        dataObj.textMarginX = n.kind === "mobile" ? -2 : 0;
      }

      elements.push({
        group: "nodes",
        data: dataObj,
        position: { x: pos.x, y: pos.y },
        classes: n.kind === "umlClass" ? "c4-umlClass" : ("c4-shaped c4-" + n.kind)
      });
    });

    spec.edges.forEach(function(e) {
      const cls = e.kind === "uml" ? ("edge-uml uml-" + (e.relationType || "association")) : "edge-c4";
      elements.push({
        group: "edges",
        data: {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label
        },
        classes: cls
      });
    });

    if (typeof window.cytoscape === "function" && cyEl) {
      if (cy) cy.destroy();
      cy = window.cytoscape({
        container: cyEl,
        elements: elements,
        style: getStylesheet(),
        layout: { name: "preset" },
        minZoom: 0.25,
        maxZoom: 2.5,
        wheelSensitivity: 0.18,
        autoungrabify: true
      });

      cy.on("tap", "node", function(evt) {
        const d = evt.target.data("rawNode");
        if (d) showNodeInspector(d);
      });
      cy.on("tap", function(evt) {
        if (evt.target === cy) showNodeInspector(null);
      });

      cy.fit(undefined, 36);
      if (cy.zoom() > 1.15) {
        cy.zoom(1.05);
        cy.center();
      }
    }

    return spec;
  }

  /* ========================================================================
     Exportador Vetorial Composto (SVG + PNG + PDF):
     Gera um SVG completo e autossuficiente com Cabeçalho, Limites, Nós,
     Setas com halo nos rótulos e Legenda C4, garantindo zero corte de borda.
     ======================================================================== */
  function intersectRect(cx, cyPos, w, h, tx, ty) {
    const dx = tx - cx;
    const dy = ty - cyPos;
    if (dx === 0 && dy === 0) return { x: cx, y: cyPos };
    const hw = w / 2;
    const hh = h / 2;
    const scaleX = dx !== 0 ? hw / Math.abs(dx) : Infinity;
    const scaleY = dy !== 0 ? hh / Math.abs(dy) : Infinity;
    const s = Math.min(scaleX, scaleY);
    return { x: cx + dx * s, y: cyPos + dy * s };
  }

  async function buildCompositeSvg(model, level, options) {
    const spec = window.C4B.DiagramLayout.buildDiagramSpec(model, level, options);
    if (!spec || spec.nodes.length === 0 || spec.emptyReason) return null;

    const positions = await window.C4B.DiagramLayout.computeElkLayout(spec, currentDirection);
    const colors = window.C4B.Config.C4_COLORS;

    // Calcula bounding box de todos os nós
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const nodeBox = {};

    spec.nodes.forEach(function(n) {
      const p = positions[n.id] || { x: 160, y: 160 };
      const x = p.x - n.metrics.width / 2;
      const y = p.y - n.metrics.height / 2;
      nodeBox[n.id] = { cx: p.x, cy: p.y, x: x, y: y, w: n.metrics.width, h: n.metrics.height };
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + n.metrics.width);
      maxY = Math.max(maxY, y + n.metrics.height);
    });

    // Calcula boundaries ao redor de seus filhos
    const boundaryBoxes = [];
    spec.boundaries.forEach(function(b) {
      const kids = spec.nodes.filter(function(n) { return n.parent === b.id; });
      if (kids.length === 0) return;
      let bx1 = Infinity, by1 = Infinity, bx2 = -Infinity, by2 = -Infinity;
      kids.forEach(function(k) {
        const nb = nodeBox[k.id];
        bx1 = Math.min(bx1, nb.x);
        by1 = Math.min(by1, nb.y);
        bx2 = Math.max(bx2, nb.x + nb.w);
        by2 = Math.max(by2, nb.y + nb.h);
      });
      const padX = 36;
      const padTop = 30;
      const padBot = 52;
      const bLabelLines = window.C4B.DiagramLayout.wrapText(b.label, 42, 2);
      const minWForLabel = bLabelLines.reduce(function(m, l) { return Math.max(m, l.length * 7 + 36); }, 230);
      const rawW = (bx2 - bx1) + padX * 2;
      const finalW = Math.max(rawW, minWForLabel);
      const extraX = (finalW - rawW) / 2;
      const box = {
        id: b.id,
        labelLines: bLabelLines,
        x: bx1 - padX - extraX,
        y: by1 - padTop,
        w: finalW,
        h: (by2 - by1) + padTop + padBot
      };
      boundaryBoxes.push(box);
      minX = Math.min(minX, box.x);
      minY = Math.min(minY, box.y);
      maxX = Math.max(maxX, box.x + box.w);
      maxY = Math.max(maxY, box.y + box.h);
    });

    const outerPad = 40;
    const headerH = 74;

    const graphW = Math.max(520, (maxX - minX) + outerPad * 2);
    const graphH = Math.max(300, (maxY - minY) + outerPad * 2);
    const totalW = Math.round(Math.max(720, graphW));

    const legendLayout = [];
    if (spec.legend.length > 0) {
      let lx = 88;
      let row = 0;
      spec.legend.forEach(function(item) {
        const itemW = 30 + item.label.length * 6.3;
        if (lx + itemW > totalW - 22 && lx > 88) {
          row += 1;
          lx = 22;
        }
        legendLayout.push({ item: item, x: lx, row: row });
        lx += itemW + 8;
      });
    }
    const legendRowsCount = legendLayout.length > 0 ? (legendLayout[legendLayout.length - 1].row + 1) : 0;
    const legendH = legendRowsCount > 0 ? (24 + legendRowsCount * 22) : 16;

    const totalH = Math.round(headerH + graphH + legendH);

    const shiftX = (totalW - (maxX - minX)) / 2 - minX;
    const shiftY = headerH + outerPad - minY;

    const svg = [];
    svg.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + totalW + '" height="' + totalH + '" viewBox="0 0 ' + totalW + ' ' + totalH + '">');
    svg.push('<defs>');
    svg.push('<marker id="arrow-c4" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="#475569"/></marker>');
    svg.push('<marker id="arrow-uml-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="#1E3A8A" stroke-width="1.6"/></marker>');
    svg.push('<marker id="arrow-uml-hollow" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto"><path d="M 1 1 L 11 6 L 1 11 Z" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="1.5"/></marker>');
    svg.push('<marker id="diamond-hollow" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="12" markerHeight="9" orient="auto"><path d="M 1 5 L 7 1 L 13 5 L 7 9 Z" fill="#FFFFFF" stroke="#1E3A8A" stroke-width="1.4"/></marker>');
    svg.push('<marker id="diamond-filled" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="12" markerHeight="9" orient="auto"><path d="M 1 5 L 7 1 L 13 5 L 7 9 Z" fill="#1E3A8A" stroke="#1E3A8A" stroke-width="1.4"/></marker>');
    svg.push('</defs>');

    // Fundo branco
    svg.push('<rect x="0" y="0" width="' + totalW + '" height="' + totalH + '" fill="#FFFFFF"/>');

    // Cabeçalho do diagrama
    const projName = (model.project && model.project.name) ? model.project.name : "Projeto";
    const teamLabel = (model.project && model.project.teamLabel) ? model.project.teamLabel : (model.meta && model.meta.teamId ? "Equipe " + model.meta.teamId : "");
    const discName = (model.meta && model.meta.discipline) ? model.meta.discipline : "C4 Model Builder";

    svg.push('<rect x="0" y="0" width="' + totalW + '" height="' + headerH + '" fill="#F8FAFC"/>');
    svg.push('<line x1="0" y1="' + headerH + '" x2="' + totalW + '" y2="' + headerH + '" stroke="#CBD5E1" stroke-width="1.2"/>');
    svg.push('<rect x="0" y="0" width="6" height="' + headerH + '" fill="#9E1B22"/>');
    svg.push('<text x="22" y="27" font-family="Segoe UI, Arial, sans-serif" font-size="16" font-weight="700" fill="#0F172A">' + xmlEscape(spec.title + " — " + spec.scope) + '</text>');
    svg.push('<text x="22" y="48" font-family="Segoe UI, Arial, sans-serif" font-size="12" fill="#475569">' + xmlEscape(projName + " · " + teamLabel + " · " + discName) + '</text>');
    svg.push('<text x="22" y="64" font-family="Segoe UI, Arial, sans-serif" font-size="11" fill="#64748B">' + xmlEscape(spec.subtitle) + '</text>');

    // Boundaries (rótulo posicionado no canto inferior esquerdo, padrão C4)
    boundaryBoxes.forEach(function(b) {
      const bx = b.x + shiftX;
      const by = b.y + shiftY;
      svg.push('<rect x="' + bx + '" y="' + by + '" width="' + b.w + '" height="' + b.h + '" rx="6" fill="#F8FAFC" fill-opacity="0.35" stroke="#64748B" stroke-width="1.8" stroke-dasharray="7 5"/>');
      const linesCount = (b.labelLines || []).length;
      (b.labelLines || []).forEach(function(line, lIdx) {
        const ly = by + b.h - 14 - (linesCount - 1 - lIdx) * 15;
        svg.push('<text x="' + (bx + 14) + '" y="' + ly + '" text-anchor="start" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="700" fill="#334155">' + xmlEscape(line) + '</text>');
      });
    });

    // Nós
    spec.nodes.forEach(function(n) {
      const nb = nodeBox[n.id];
      const nx = nb.x + shiftX;
      const ny = nb.y + shiftY;
      const w = nb.w;
      const h = nb.h;
      const m = n.metrics;

      if (n.kind === "umlClass") {
        svg.push(buildUmlCardSvgString(n, nx, ny));
        return;
      }

      const palette = colors[n.kind] || colors.container;
      svg.push('<g transform="translate(' + nx + ',' + ny + ')">' + buildNodeShapeInnerSvg(n.kind, w, h, palette) + '</g>');

      const textX = (n.kind === "mobile") ? (nx + w / 2 - 2) : (nx + w / 2);
      const topPad = m.topPad || 14;
      const bottomPad = m.bottomPad || 14;
      const textH = m.titleLines.length * 17 + m.stereoLines.length * 15 + (m.descLines.length > 0 ? 5 + m.descLines.length * 15 : 0);
      const safeH = h - topPad - bottomPad;
      let curY = ny + topPad + Math.max(0, (safeH - textH) / 2) + 12;

      m.titleLines.forEach(function(l) {
        svg.push('<text x="' + textX + '" y="' + curY + '" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" fill="' + palette.text + '">' + xmlEscape(l) + '</text>');
        curY += 17;
      });
      m.stereoLines.forEach(function(l) {
        svg.push('<text x="' + textX + '" y="' + curY + '" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" font-weight="600" fill="' + palette.text + '" fill-opacity="0.92">' + xmlEscape(l) + '</text>');
        curY += 15;
      });
      if (m.descLines.length > 0) {
        curY += 5;
        m.descLines.forEach(function(l) {
          svg.push('<text x="' + textX + '" y="' + curY + '" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="11" fill="' + palette.text + '" fill-opacity="0.95">' + xmlEscape(l) + '</text>');
          curY += 15;
        });
      }
    });

    // Agrupa arestas paralelas para curvar suavemente e evitar sobreposição de rótulos
    const pairGroups = {};
    spec.edges.forEach(function(e) {
      const pairKey = [e.source, e.target].sort().join("--");
      if (!pairGroups[pairKey]) pairGroups[pairKey] = [];
      pairGroups[pairKey].push(e);
    });

    spec.edges.forEach(function(e) {
      const sBox = nodeBox[e.source];
      const tBox = nodeBox[e.target];
      if (!sBox || !tBox) return;

      const sCx = sBox.cx + shiftX;
      const sCy = sBox.cy + shiftY;
      const tCx = tBox.cx + shiftX;
      const tCy = tBox.cy + shiftY;

      const pairKey = [e.source, e.target].sort().join("--");
      const grp = pairGroups[pairKey];
      const idx = grp.indexOf(e);
      const offsetMag = grp.length > 1 ? (idx - (grp.length - 1) / 2) * 42 : 0;

      const dx = tCx - sCx;
      const dy = tCy - sCy;
      const dist = Math.hypot(dx, dy) || 1;
      const nxVec = -dy / dist;
      const nyVec = dx / dist;

      const ctrlX = (sCx + tCx) / 2 + nxVec * offsetMag;
      const ctrlY = (sCy + tCy) / 2 + nyVec * offsetMag;

      const pStart = intersectRect(sCx, sCy, sBox.w + 4, sBox.h + 4, ctrlX, ctrlY);
      const pEnd = intersectRect(tCx, tCy, tBox.w + 6, tBox.h + 6, ctrlX, ctrlY);

      let strokeColor = "#475569";
      let dashAttr = ' stroke-dasharray="6 4"';
      let markerEnd = ' marker-end="url(#arrow-c4)"';
      let markerStart = "";

      if (e.kind === "uml") {
        strokeColor = "#1E3A8A";
        const rt = e.relationType || "association";
        dashAttr = (rt === "dependency" || rt === "implementation") ? ' stroke-dasharray="6 4"' : "";
        if (rt === "inheritance" || rt === "implementation") markerEnd = ' marker-end="url(#arrow-uml-hollow)"';
        else if (rt === "aggregation") { markerEnd = ""; markerStart = ' marker-start="url(#diamond-hollow)"'; }
        else if (rt === "composition") { markerEnd = ""; markerStart = ' marker-start="url(#diamond-filled)"'; }
        else markerEnd = ' marker-end="url(#arrow-uml-open)"';
      }

      svg.push('<path d="M ' + pStart.x + ' ' + pStart.y + ' Q ' + ctrlX + ' ' + ctrlY + ' ' + pEnd.x + ' ' + pEnd.y + '" fill="none" stroke="' + strokeColor + '" stroke-width="1.8"' + dashAttr + markerStart + markerEnd + '/>');

      if (e.label) {
        const lx = 0.25 * pStart.x + 0.5 * ctrlX + 0.25 * pEnd.x;
        const ly = 0.25 * pStart.y + 0.5 * ctrlY + 0.25 * pEnd.y;
        const lines = e.label.split("\n");
        const maxChars = lines.reduce(function(m, l) { return Math.max(m, l.length); }, 6);
        const boxW = maxChars * 6.5 + 14;
        const boxH = lines.length * 14 + 8;
        svg.push('<rect x="' + (lx - boxW / 2) + '" y="' + (ly - boxH / 2) + '" width="' + boxW + '" height="' + boxH + '" rx="4" fill="#FFFFFF" fill-opacity="0.94" stroke="#E2E8F0" stroke-width="1"/>');
        lines.forEach(function(line, lIdx) {
          const ty = (ly - boxH / 2) + 14 + lIdx * 14;
          svg.push('<text x="' + lx + '" y="' + ty + '" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="10.5" font-weight="600" fill="#1E293B">' + xmlEscape(line) + '</text>');
        });
      }
    });

    // Barra de Legenda no rodapé do diagrama (com quebra de linha automática)
    if (legendLayout.length > 0) {
      const lyBase = totalH - legendH;
      svg.push('<rect x="0" y="' + lyBase + '" width="' + totalW + '" height="' + legendH + '" fill="#F8FAFC"/>');
      svg.push('<line x1="0" y1="' + lyBase + '" x2="' + totalW + '" y2="' + lyBase + '" stroke="#CBD5E1" stroke-width="1"/>');
      svg.push('<text x="22" y="' + (lyBase + 25) + '" font-family="Segoe UI, Arial, sans-serif" font-size="11.5" font-weight="700" fill="#334155">Legenda:</text>');
      legendLayout.forEach(function(entry) {
        const yRow = lyBase + 14 + entry.row * 22;
        svg.push(buildLegendSymbolSvg(entry.item, entry.x, yRow));
        svg.push('<text x="' + (entry.x + 20) + '" y="' + (yRow + 11) + '" font-family="Segoe UI, Arial, sans-serif" font-size="11" fill="#334155">' + xmlEscape(entry.item.label) + '</text>');
      });
    }

    svg.push("</svg>");
    return { svgString: svg.join(""), width: totalW, height: totalH, spec: spec };
  }

  function svgToPngDataUrl(svgString, width, height, scale) {
    return new Promise(function(resolve, reject) {
      const s = scale || 2.5;
      const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = function() {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(width * s);
          canvas.height = Math.round(height * s);
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(s, s);
          ctx.drawImage(img, 0, 0, width, height);
          URL.revokeObjectURL(url);
          resolve({
            dataUrl: canvas.toDataURL("image/png"),
            width: width,
            height: height
          });
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = function(e) {
        URL.revokeObjectURL(url);
        reject(e);
      };
      img.src = url;
    });
  }

  async function renderDiagramToPng(model, level, options, scale) {
    const comp = await buildCompositeSvg(model, level, options);
    if (!comp) return null;
    const png = await svgToPngDataUrl(comp.svgString, comp.width, comp.height, scale || 2.5);
    return {
      dataUrl: png.dataUrl,
      width: comp.width,
      height: comp.height,
      spec: comp.spec
    };
  }

  function triggerDownload(urlOrBlob, filename) {
    const a = document.createElement("a");
    let url = urlOrBlob;
    let revoke = false;
    if (urlOrBlob instanceof Blob) {
      url = URL.createObjectURL(urlOrBlob);
      revoke = true;
    }
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    if (revoke) setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
  }

  async function exportCurrentSvg(model, level, options) {
    const comp = await buildCompositeSvg(model, level, options);
    if (!comp) {
      window.C4B.UI.showToast("Adicione elementos ao diagrama antes de exportar.", "warn");
      return;
    }
    const slug = window.C4B.Utils.slugify;
    const name = "C4-Nivel" + level + "-" + slug(model.project.name || "Diagrama") + ".svg";
    const blob = new Blob([comp.svgString], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, name);
    window.C4B.UI.showToast("Diagrama SVG exportado com sucesso.", "ok");
  }

  async function exportCurrentPng(model, level, options) {
    const res = await renderDiagramToPng(model, level, options, 2.5);
    if (!res) {
      window.C4B.UI.showToast("Adicione elementos ao diagrama antes de exportar.", "warn");
      return;
    }
    const slug = window.C4B.Utils.slugify;
    const name = "C4-Nivel" + level + "-" + slug(model.project.name || "Diagrama") + ".png";
    triggerDownload(res.dataUrl, name);
    window.C4B.UI.showToast("Diagrama PNG em alta resolução exportado.", "ok");
  }

  function zoomIn() {
    if (!cy) return;
    cy.zoom({ level: Math.min(2.5, cy.zoom() * 1.2), renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  }

  function zoomOut() {
    if (!cy) return;
    cy.zoom({ level: Math.max(0.25, cy.zoom() / 1.2), renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  }

  function fit() {
    if (!cy) return;
    cy.fit(undefined, 36);
  }

  function resize() {
    if (!cy) return;
    cy.resize();
    cy.fit(undefined, 36);
  }

  function toggleDirection() {
    currentDirection = currentDirection === "DOWN" ? "RIGHT" : "DOWN";
    return currentDirection;
  }

  function getDirection() {
    return currentDirection;
  }

  return {
    renderDiagram: renderDiagram,
    buildCompositeSvg: buildCompositeSvg,
    renderDiagramToPng: renderDiagramToPng,
    exportCurrentSvg: exportCurrentSvg,
    exportCurrentPng: exportCurrentPng,
    zoomIn: zoomIn,
    zoomOut: zoomOut,
    fit: fit,
    resize: resize,
    toggleDirection: toggleDirection,
    getDirection: getDirection
  };
})();
