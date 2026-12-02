/* ==========================================================================
   Geração do Documento Acadêmico em PDF (jsPDF) e Exportação de Diagramas
   Pronto para entrega no Google Classroom.
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.PdfExport = (function() {
  let cachedLogoInfo = null;

  function loadLogoDataUrl() {
    if (cachedLogoInfo) return Promise.resolve(cachedLogoInfo);
    return new Promise(function(resolve) {
      const imgEl = document.getElementById("uepb-logo-img");
      if (!imgEl || !imgEl.complete || imgEl.naturalWidth === 0) {
        resolve(null);
        return;
      }
      try {
        const canvas = document.createElement("canvas");
        canvas.width = imgEl.naturalWidth;
        canvas.height = imgEl.naturalHeight;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(imgEl, 0, 0);
        cachedLogoInfo = {
          dataUrl: canvas.toDataURL("image/png"),
          width: imgEl.naturalWidth,
          height: imgEl.naturalHeight
        };
        resolve(cachedLogoInfo);
      } catch (e) {
        resolve(null);
      }
    });
  }

  function buildPdfFilename(model) {
    const slug = window.C4B.Utils.slugify;
    return [
      "C4Model",
      slug(model.meta.disciplineCode || model.meta.discipline),
      slug(model.meta.turmaKey || "Turma"),
      slug(model.meta.teamId || "Grupo"),
      slug(model.project.name || "Projeto")
    ].join("-") + ".pdf";
  }

  async function exportSingleDiagramPdf(model, level, options) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      window.C4B.UI.showToast("Biblioteca jsPDF não carregada. Verifique sua conexão.", "err");
      return;
    }
    const pngRes = await window.C4B.DiagramEngine.renderDiagramToPng(model, level, options, 1.8);
    if (!pngRes) {
      window.C4B.UI.showToast("Adicione elementos ao diagrama antes de exportar para PDF.", "warn");
      return;
    }

    const jsPDF = window.jspdf.jsPDF;
    const landscape = pngRes.width >= pngRes.height * 1.1;
    const doc = new jsPDF({
      orientation: landscape ? "l" : "p",
      unit: "mm",
      format: "a4",
      compress: true
    });

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 12;
    const maxW = pageW - margin * 2;
    const maxH = pageH - margin * 2 - 12;

    const ratio = Math.min(maxW / pngRes.width, maxH / pngRes.height);
    const drawW = pngRes.width * ratio;
    const drawH = pngRes.height * ratio;
    const drawX = (pageW - drawW) / 2;
    const drawY = margin;

    doc.addImage(pngRes.dataUrl, "PNG", drawX, drawY, drawW, drawH, undefined, "FAST");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      (model.meta.institution || "UEPB") + " · " + (model.meta.discipline || "") + " · Gerado em " + window.C4B.Utils.formatDateBr(new Date()),
      margin,
      pageH - 7
    );

    const slug = window.C4B.Utils.slugify;
    doc.save("C4-Nivel" + level + "-" + slug(model.project.name || "Diagrama") + ".pdf");
    window.C4B.UI.showToast("PDF do diagrama exportado com sucesso.", "ok");
  }

  async function generateAcademicPdf(model) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      window.C4B.UI.showToast("Biblioteca jsPDF não carregada. Verifique sua conexão.", "err");
      return;
    }

    window.C4B.UI.showToast("Gerando documento acadêmico em PDF...", "info");

    const jsPDF = window.jspdf.jsPDF;
    const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4", compress: true });
    const margin = 16;
    const logoData = await loadLogoDataUrl();
    const p = model.project;
    const m = model.meta;
    const a = model.architecture;
    const c4 = model.c4;

    function getDims() {
      return {
        w: doc.internal.pageSize.getWidth(),
        h: doc.internal.pageSize.getHeight(),
        usableW: doc.internal.pageSize.getWidth() - margin * 2
      };
    }

    let curY = margin;

    function addSectionPage(orientation) {
      doc.addPage("a4", orientation || "p");
      curY = 22;
    }

    function ensureSpace(neededMm) {
      const dims = getDims();
      if (curY + neededMm > dims.h - 18) {
        addSectionPage("p");
      }
    }

    function writeHeading(numTitle) {
      ensureSpace(16);
      const dims = getDims();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13.5);
      doc.setTextColor(158, 27, 34); // Vermelho UEPB
      doc.text(numTitle, margin, curY);
      curY += 2.5;
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.4);
      doc.line(margin, curY, dims.w - margin, curY);
      curY += 6.5;
    }

    function writeSubHeading(title) {
      ensureSpace(11);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(title, margin, curY);
      curY += 5.5;
    }

    function writeLabelParagraph(label, text) {
      const val = String(text || "").trim() || "Não informado.";
      const dims = getDims();
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(30, 41, 59);
      ensureSpace(10);
      doc.text(label, margin, curY);
      curY += 4.8;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.8);
      doc.setTextColor(51, 65, 85);
      const lines = doc.splitTextToSize(val, dims.usableW);
      lines.forEach(function(line) {
        ensureSpace(5);
        doc.text(line, margin, curY);
        curY += 4.7;
      });
      curY += 2.5;
    }

    function writeTable(headers, rows, colWidthsPct) {
      const dims = getDims();
      if (!rows || rows.length === 0) {
        writeLabelParagraph("", "Nenhum registro cadastrado nesta seção.");
        return;
      }

      const colWidths = colWidthsPct.map(function(pct) { return dims.usableW * pct; });

      function drawHeaderRow() {
        doc.setFillColor(15, 23, 42);
        doc.rect(margin, curY, dims.usableW, 7.5, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.8);
        doc.setTextColor(255, 255, 255);
        let x = margin + 2;
        headers.forEach(function(h, idx) {
          doc.text(String(h), x, curY + 5);
          x += colWidths[idx];
        });
        curY += 7.5;
      }

      ensureSpace(16);
      drawHeaderRow();

      rows.forEach(function(row, rIdx) {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.6);
        const wrappedCols = row.map(function(cell, idx) {
          return doc.splitTextToSize(String(cell || "—"), colWidths[idx] - 4);
        });
        const maxLines = wrappedCols.reduce(function(mx, arr) { return Math.max(mx, arr.length); }, 1);
        const rowH = Math.max(6.8, maxLines * 4.2 + 2.8);

        if (curY + rowH > dims.h - 18) {
          addSectionPage("p");
          drawHeaderRow();
        }

        if (rIdx % 2 === 1) {
          doc.setFillColor(248, 250, 252);
          doc.rect(margin, curY, dims.usableW, rowH, "F");
        }
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.rect(margin, curY, dims.usableW, rowH, "S");

        doc.setTextColor(30, 41, 59);
        let x = margin + 2;
        wrappedCols.forEach(function(lines, idx) {
          lines.forEach(function(l, lIdx) {
            doc.text(l, x, curY + 4.4 + lIdx * 4.2);
          });
          x += colWidths[idx];
        });
        curY += rowH;
      });
      curY += 5;
    }

    async function embedDiagramSection(level, options, caption) {
      const pngRes = await window.C4B.DiagramEngine.renderDiagramToPng(model, level, options, 1.8);
      if (!pngRes) return false;

      const isWide = pngRes.width > pngRes.height * 1.15;
      addSectionPage(isWide ? "l" : "p");
      const dims = getDims();

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text(caption, margin, curY);
      curY += 5;

      const availW = dims.usableW;
      const availH = dims.h - curY - 16;
      const ratio = Math.min(availW / pngRes.width, availH / pngRes.height);
      const drawW = pngRes.width * ratio;
      const drawH = pngRes.height * ratio;
      const drawX = margin + (availW - drawW) / 2;

      doc.setDrawColor(203, 213, 225);
      doc.rect(drawX - 0.5, curY - 0.5, drawW + 1, drawH + 1, "S");
      doc.addImage(pngRes.dataUrl, "PNG", drawX, curY, drawW, drawH, undefined, "FAST");
      curY += drawH + 6;
      return true;
    }

    // ==================== CAPA ====================
    const coverDims = getDims();
    doc.setFillColor(158, 27, 34);
    doc.rect(0, 0, coverDims.w, 6, "F");

    if (logoData && logoData.dataUrl) {
      try {
        const logoH = 38;
        const ratio = logoData.width && logoData.height ? (logoData.width / logoData.height) : 1;
        const logoW = Math.min(110, logoH * ratio);
        const finalH = logoW / ratio;
        doc.addImage(logoData.dataUrl, "PNG", (coverDims.w - logoW) / 2, 18 + (38 - finalH) / 2, logoW, finalH);
      } catch (e) {}
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(String(m.institution || "Universidade Estadual da Paraíba — UEPB").toUpperCase(), coverDims.w / 2, 66, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(71, 85, 105);
    doc.text("Disciplina: " + (m.discipline || "Engenharia de Software") + " (" + (m.turmaLabel || "") + ")", coverDims.w / 2, 75, { align: "center" });
    if (m.professor) {
      doc.text("Professor(a): " + m.professor, coverDims.w / 2, 82, { align: "center" });
    }

    doc.setDrawColor(158, 27, 34);
    doc.setLineWidth(0.8);
    doc.line(35, 93, coverDims.w - 35, 93);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(15, 23, 42);
    doc.text("Documento de Arquitetura de Software", coverDims.w / 2, 114, { align: "center" });
    doc.setFontSize(14);
    doc.setTextColor(158, 27, 34);
    doc.text("Arquitetura de Software — C4 Model", coverDims.w / 2, 123, { align: "center" });

    const teamLabelClean = (p.teamLabel && p.teamLabel.trim())
      ? p.teamLabel.trim()
      : (m.teamId ? "Equipe " + m.teamId : "—");
    const teamDisplay = (m.teamId && teamLabelClean.indexOf(m.teamId) === -1)
      ? (m.teamId + " — " + teamLabelClean)
      : teamLabelClean;

    const coverRows = [
      ["Projeto", p.name || "Não informado"],
      ["Equipe", teamDisplay],
      ["Integrantes", (p.integrantes || []).length > 0 ? p.integrantes.join(", ") : "Não informado"],
      ["Turma / Sem.", (m.turmaLabel || "") + " · Semestre " + (m.semester || "")],
      ["Versão", p.docVersion || "1.0"],
      ["Gerado em", window.C4B.Utils.formatDateBr(new Date())]
    ];

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    let totalBoxContentH = 12;
    const measuredCoverRows = coverRows.map(function(pair) {
      const wrapped = doc.splitTextToSize(String(pair[1] || "—"), coverDims.usableW - 48);
      const rowH = Math.max(7, wrapped.length * 5.2 + 2);
      totalBoxContentH += rowH;
      return { lbl: pair[0], wrapped: wrapped, rowH: rowH };
    });
    const coverBoxH = Math.max(72, Math.min(coverDims.h - 142 - 24, totalBoxContentH + 8));

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, 142, coverDims.usableW, coverBoxH, 2, 2, "FD");

    let cyCover = 154;
    measuredCoverRows.forEach(function(item) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text(item.lbl + ":", margin + 8, cyCover);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(51, 65, 85);
      doc.text(item.wrapped, margin + 40, cyCover);
      cyCover += item.rowH;
    });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text("C4 Model Builder — UEPB", coverDims.w / 2, coverDims.h - 18, { align: "center" });

    // ==================== 1. APRESENTAÇÃO DO PROJETO ====================
    addSectionPage("p");
    writeHeading("1. Apresentação do Projeto");
    writeLabelParagraph("1.1 Descrição Geral", p.description);
    const problemAndGoal = [p.problem, (p.objective && p.objective !== p.problem) ? p.objective : ""].filter(Boolean).join("\n");
    writeLabelParagraph("1.2 Problema e Objetivo Principal", problemAndGoal);
    if (p.targetAudience && p.targetAudience.trim()) {
      writeLabelParagraph("1.3 Público-Alvo", p.targetAudience);
    }
    if (p.repoUrl && p.repoUrl.trim()) {
      writeLabelParagraph("1.4 Repositório / Quadro do Projeto", p.repoUrl);
    }

    // ==================== 2. DECISÕES ARQUITETURAIS ====================
    writeHeading("2. Decisões Arquiteturais");
    const stylesTxt = (a.primaryStyles || []).concat(a.otherStyle ? [a.otherStyle] : []).join(", ");
    const patternsTxt = (a.complementaryPatterns || []).concat(a.otherPattern ? [a.otherPattern] : []).join(", ");
    writeLabelParagraph("2.1 Arquitetura Principal Escolhida", stylesTxt);
    writeLabelParagraph("2.2 Tecnologias Principais", (a.technologies || []).join(", "));
    writeLabelParagraph("2.3 Justificativa da Escolha", a.justification);
    if (patternsTxt) writeLabelParagraph("2.4 Padrões Complementares", patternsTxt);
    const altTxt = [a.alternativesConsidered, a.reasonsNotChosen, a.limitations].filter(Boolean).join("\n");
    if (altTxt) writeLabelParagraph("2.5 Alternativas Descartadas e Limitações", altTxt);
    const nfrTxt = [a.nonFunctionalRequirements, a.technicalConstraints, a.expectedBenefits].filter(Boolean).join("\n");
    if (nfrTxt) writeLabelParagraph("2.6 Requisitos Não Funcionais e Restrições", nfrTxt);

    if (a.adrs && a.adrs.length > 0) {
      writeSubHeading("2.7 Registros de Decisão Arquitetural (ADR)");
      writeTable(
        ["ID", "Decisão", "O que foi definido e motivo"],
        a.adrs.map(function(adr) {
          return [
            adr.id,
            adr.title,
            ["Definição: " + (adr.decision || "—"), adr.justification ? "Motivo: " + adr.justification : "", adr.context ? "Contexto: " + adr.context : "", adr.consequences ? "Consequências: " + adr.consequences : ""].filter(Boolean).join("\n")
          ];
        }),
        [0.14, 0.28, 0.58]
      );
    }

    // ==================== 3. NÍVEL 1 — CONTEXTO ====================
    await embedDiagramSection(1, {}, "3. Nível 1 — Diagrama de Contexto");
    addSectionPage("p");
    writeHeading("3. Detalhamento do Nível 1 — Contexto");
    writeSubHeading("3.1 Pessoas e Usuários");
    writeTable(
      ["ID", "Pessoa / Usuário", "O que faz no sistema"],
      (c4.persons || []).map(function(x) {
        const txt = [x.role, x.description].filter(Boolean).join(" — ") || "—";
        return [x.id, x.name, txt];
      }),
      [0.12, 0.28, 0.60]
    );
    writeSubHeading("3.2 Sistemas Externos");
    writeTable(
      ["ID", "Sistema Externo", "Para que é usado"],
      (c4.externalSystems || []).map(function(x) {
        const txt = [x.purpose, (x.description && x.description !== x.purpose) ? x.description : ""].filter(Boolean).join(" — ") || "—";
        return [x.id, x.name, txt];
      }),
      [0.12, 0.28, 0.60]
    );
    writeSubHeading("3.3 Relacionamentos do Contexto");
    writeTable(
      ["ID", "Origem", "Destino", "Interação"],
      (c4.contextRelationships || []).map(function(r) {
        return [
          r.id,
          window.C4B.Model.resolveElementLabel(model, r.sourceId),
          window.C4B.Model.resolveElementLabel(model, r.targetId),
          r.description
        ];
      }),
      [0.12, 0.26, 0.26, 0.36]
    );

    // ==================== 4. NÍVEL 2 — CONTÊINERES ====================
    await embedDiagramSection(2, {}, "4. Nível 2 — Diagrama de Contêineres");
    addSectionPage("p");
    writeHeading("4. Detalhamento do Nível 2 — Contêineres");
    writeSubHeading("4.1 Contêineres do Sistema");
    writeTable(
      ["ID", "Nome", "Tipo / Tecnologia", "Responsabilidade"],
      (c4.containers || []).map(function(c) {
        return [c.id, c.name, (c.type || "") + (c.technology ? " (" + c.technology + ")" : ""), c.responsibility || c.description || "—"];
      }),
      [0.11, 0.22, 0.25, 0.42]
    );
    writeSubHeading("4.2 Relacionamentos entre Contêineres");
    writeTable(
      ["ID", "Origem", "Destino", "Comunicação", "Protocolo"],
      (c4.containerRelationships || []).map(function(r) {
        return [
          r.id,
          window.C4B.Model.resolveElementLabel(model, r.sourceId),
          window.C4B.Model.resolveElementLabel(model, r.targetId),
          r.description,
          r.protocol || "—"
        ];
      }),
      [0.10, 0.23, 0.23, 0.29, 0.15]
    );

    // ==================== 5. NÍVEL 3 — COMPONENTES ====================
    const containers = c4.containers || [];
    const modeledContainers = containers.filter(function(cnt) {
      return (c4.components || []).some(function(cmp) { return cmp.containerId === cnt.id; });
    });

    if (modeledContainers.length > 0) {
      for (let i = 0; i < modeledContainers.length; i++) {
        const cnt = modeledContainers[i];
        await embedDiagramSection(3, { containerId: cnt.id }, "5." + (i + 1) + " Nível 3 — Componentes de " + cnt.name);
        addSectionPage("p");
        writeHeading("5." + (i + 1) + " Componentes de " + cnt.name + " (" + cnt.id + ")");
        const cmps = (c4.components || []).filter(function(c) { return c.containerId === cnt.id; });
        writeTable(
          ["ID", "Componente", "Tipo / Tecnologia", "Responsabilidade"],
          cmps.map(function(c) {
            return [c.id, c.name, (c.type || "") + (c.technology ? " (" + c.technology + ")" : ""), c.responsibility || c.description || "—"];
          }),
          [0.11, 0.23, 0.24, 0.42]
        );
        const cmpRels = (c4.componentRelationships || []).filter(function(r) { return r.containerId === cnt.id; });
        if (cmpRels.length > 0) {
          writeSubHeading("Dependências internas e externas");
          writeTable(
            ["ID", "Origem", "Destino", "Descrição", "Protocolo"],
            cmpRels.map(function(r) {
              return [
                r.id,
                window.C4B.Model.resolveElementLabel(model, r.sourceId),
                window.C4B.Model.resolveElementLabel(model, r.targetId),
                r.description,
                r.protocol || "—"
              ];
            }),
            [0.10, 0.23, 0.23, 0.29, 0.15]
          );
        }
      }
    }

    // ==================== 6. REFERÊNCIAS ====================
    addSectionPage("p");
    writeHeading("6. Referências");
    const refs = (Array.isArray(p.references) && p.references.length > 0)
      ? p.references
      : ["BROWN, Simon. The C4 model for visualising software architecture. Disponível em: https://c4model.com/."];
    refs.forEach(function(ref, idx) {
      writeLabelParagraph("[" + (idx + 1) + "]", ref);
    });

    // Cabeçalho e rodapé com numeração em todas as páginas após a capa
    const totalPages = doc.getNumberOfPages();
    for (let pg = 2; pg <= totalPages; pg++) {
      doc.setPage(pg);
      const dims = getDims();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text((p.name || "Projeto") + " — " + (p.teamLabel || m.teamId) + " (" + (m.discipline || "") + ")", margin, 11);
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, 13.5, dims.w - margin, 13.5);

      doc.line(margin, dims.h - 13, dims.w - margin, dims.h - 13);
      doc.text("UEPB · C4 Model Builder · Documento Acadêmico", margin, dims.h - 8);
      doc.text("Página " + pg + " de " + totalPages, dims.w - margin, dims.h - 8, { align: "right" });
    }

    const filename = buildPdfFilename(model);
    doc.save(filename);
    window.C4B.UI.showToast("PDF acadêmico gerado: " + filename, "ok");
  }

  return {
    buildPdfFilename: buildPdfFilename,
    exportSingleDiagramPdf: exportSingleDiagramPdf,
    generateAcademicPdf: generateAcademicPdf
  };
})();
