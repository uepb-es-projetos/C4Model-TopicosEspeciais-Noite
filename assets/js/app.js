/* ==========================================================================
   Controlador Principal da Aplicação (Navegação por Abas, Autosave e Diagrama)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.App = (function() {
  let currentTeam = null;
  let currentModel = null;
  let currentStepId = "project";
  let diagramTimer = null;

  function hydrateDocumentTitle() {
    const cfg = window.TURMA_CONFIG;
    document.title = "C4 Model Builder · " + cfg.discipline + " (" + cfg.turmaLabel + ")";
  }

  function getActiveDiagramLevelAndOptions() {
    const step = window.C4B.Config.STEPS.find(function(s) { return s.id === currentStepId; });
    if (step && step.diagramLevel) {
      if (step.diagramLevel === 3) {
        return { level: 3, options: { containerId: window.C4B.ComponentsStep.getSelectedContainerId(currentModel) } };
      }
      return { level: step.diagramLevel, options: {} };
    }
    return { level: null, options: {} };
  }

  function updateProjectHeader() {
    if (!currentModel) return;
    document.getElementById("ws-team-id").textContent = currentModel.meta.teamId || "E1";
    document.getElementById("ws-project-name").textContent = currentModel.project.name || "Projeto sem nome";

    const stepObj = window.C4B.Config.STEPS.find(function(s) { return s.id === currentStepId; });
    const stepCounterEl = document.getElementById("ws-step-counter");
    if (stepCounterEl && stepObj) {
      stepCounterEl.textContent = "Etapa " + stepObj.num + " de " + window.C4B.Config.STEPS.length;
    }

    const demoBadge = document.getElementById("ws-demo-badge");
    if (demoBadge) demoBadge.classList.toggle("is-hidden", !currentModel.meta.isDemo);

    const headerPdfBtn = document.getElementById("btn-header-pdf");
    if (headerPdfBtn) {
      headerPdfBtn.classList.toggle("is-hidden", currentStepId === "export");
    }
  }

  function renderHorizontalTabs() {
    const nav = document.getElementById("steps-nav");
    if (!nav) return;
    nav.textContent = "";

    window.C4B.Config.STEPS.forEach(function(step) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-nav-btn" + (step.id === currentStepId ? " active" : "");
      btn.textContent = step.title;
      btn.setAttribute("aria-current", step.id === currentStepId ? "page" : "false");
      btn.onclick = function() { navigateToStep(step.id); };
      nav.appendChild(btn);
    });
  }

  function renderDiagramSelectorBar(info) {
    const bar = document.getElementById("diagram-selector-bar");
    if (!bar || !currentModel) return;
    bar.textContent = "";

    if (info.level === 3 && (currentModel.c4.containers || []).length > 0) {
      bar.classList.remove("is-hidden");
      const lbl = document.createElement("label");
      lbl.textContent = "Contêiner exibido:";
      lbl.setAttribute("for", "diag-sel-cnt");
      const sel = document.createElement("select");
      sel.id = "diag-sel-cnt";
      currentModel.c4.containers.forEach(function(c) {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.id + " · " + c.name;
        if (c.id === info.options.containerId) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.onchange = function() {
        window.C4B.ComponentsStep.setSelectedContainerId(sel.value);
        renderCurrentStep();
      };
      bar.appendChild(lbl);
      bar.appendChild(sel);
    } else {
      bar.classList.add("is-hidden");
    }
  }

  function refreshDiagramLive() {
    const diagramPane = document.getElementById("diagram-pane");
    const info = getActiveDiagramLevelAndOptions();

    if (!info.level) {
      if (diagramPane) diagramPane.classList.add("is-hidden");
      return;
    }

    if (diagramPane) diagramPane.classList.remove("is-hidden");
    renderDiagramSelectorBar(info);

    clearTimeout(diagramTimer);
    diagramTimer = setTimeout(function() {
      window.C4B.DiagramEngine.renderDiagram(currentModel, info.level, info.options);
    }, 60);
  }

  function handleModelChange(opts) {
    const o = opts || {};
    window.C4B.Storage.saveModel(currentModel, window.TURMA_CONFIG);
    updateProjectHeader();

    if (o.rerender) {
      renderCurrentStep();
    } else if (o.updateDiagram) {
      refreshDiagramLive();
    }
  }

  function resetStepEditors() {
    [
      window.C4B.ProjectStep,
      window.C4B.ArchitectureStep,
      window.C4B.ContextStep,
      window.C4B.ContainersStep,
      window.C4B.ComponentsStep
    ].forEach(function(mod) {
      if (mod && typeof mod.resetState === "function") mod.resetState();
    });
  }

  function setDiagramFullscreen(active) {
    const pane = document.getElementById("diagram-pane");
    const btn = document.getElementById("btn-fullscreen");
    if (!pane) return;
    pane.classList.toggle("is-fullscreen", Boolean(active));
    if (btn) btn.textContent = pane.classList.contains("is-fullscreen") ? "Sair da tela cheia" : "Tela cheia";
    setTimeout(function() { window.C4B.DiagramEngine.resize(); }, 80);
  }

  function navigateToStep(stepId) {
    const pane = document.getElementById("diagram-pane");
    if (pane && pane.classList.contains("is-fullscreen")) {
      setDiagramFullscreen(false);
    }
    if (currentModel) {
      window.C4B.Storage.saveModel(currentModel, window.TURMA_CONFIG);
    }
    currentStepId = stepId;
    renderWorkspace();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderBottomStepNav() {
    const nav = document.getElementById("step-bottom-nav");
    if (!nav) return;
    nav.textContent = "";

    const steps = window.C4B.Config.STEPS;
    const idx = steps.findIndex(function(s) { return s.id === currentStepId; });
    if (idx === -1) return;

    const prevStep = idx > 0 ? steps[idx - 1] : null;
    const nextStep = idx < steps.length - 1 ? steps[idx + 1] : null;

    if (prevStep) {
      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.className = "btn";
      backBtn.textContent = "Voltar";
      backBtn.onclick = function() { navigateToStep(prevStep.id); };
      nav.appendChild(backBtn);
    } else {
      nav.appendChild(document.createElement("span"));
    }

    if (nextStep) {
      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "btn btn-primary";
      nextBtn.textContent = "Salvar e continuar";
      nextBtn.onclick = function() { navigateToStep(nextStep.id); };
      nav.appendChild(nextBtn);
    } else {
      nav.appendChild(document.createElement("span"));
    }
  }

  function renderCurrentStep() {
    const formPane = document.getElementById("form-pane");
    if (!formPane || !currentModel) return;
    const validation = window.C4B.Validation.validateModel(currentModel, window.TURMA_CONFIG);
    renderHorizontalTabs();
    updateProjectHeader();

    if (currentStepId === "project") {
      window.C4B.ProjectStep.render(formPane, currentModel, handleModelChange, navigateToStep);
    } else if (currentStepId === "architecture") {
      window.C4B.ArchitectureStep.render(formPane, currentModel, handleModelChange, navigateToStep);
    } else if (currentStepId === "context") {
      window.C4B.ContextStep.render(formPane, currentModel, handleModelChange, navigateToStep);
    } else if (currentStepId === "containers") {
      window.C4B.ContainersStep.render(formPane, currentModel, handleModelChange, navigateToStep);
    } else if (currentStepId === "components") {
      window.C4B.ComponentsStep.render(formPane, currentModel, handleModelChange, navigateToStep);
    } else if (currentStepId === "review") {
      window.C4B.UI.renderReviewStep(formPane, currentModel, validation, navigateToStep);
    } else if (currentStepId === "export") {
      window.C4B.UI.renderExportStep(formPane, currentModel, validation, {
        onNavigate: navigateToStep,
        onExportFullPdf: function() { window.C4B.PdfExport.generateAcademicPdf(currentModel); },
        onExportJson: function() { window.C4B.JsonManager.exportJson(currentModel); },
        onTriggerImport: function() { document.getElementById("json-file-input").click(); },
        onResetData: function() {
          window.C4B.UI.openConfirmModal(
            "Limpar dados da equipe",
            "Tem certeza de que deseja apagar todo o preenchimento salvo neste navegador para \"" + (currentModel.project.name || "esta equipe") + "\"? Esta ação não pode ser desfeita.",
            "Limpar dados",
            function() {
              resetStepEditors();
              window.C4B.Storage.clearTeamData(window.TURMA_CONFIG, currentTeam.id, currentTeam.isDemo);
              currentModel = currentTeam.isDemo
                ? window.C4B.Demo.createDemoModel(window.TURMA_CONFIG)
                : window.C4B.Model.createEmptyModel(window.TURMA_CONFIG, currentTeam);
              window.C4B.Storage.saveModel(currentModel, window.TURMA_CONFIG);
              window.C4B.UI.showToast("Dados da equipe reiniciados.", "info");
              renderWorkspace();
            }
          );
        }
      });
    }

    refreshDiagramLive();
    renderBottomStepNav();
  }

  function renderWorkspace() {
    document.getElementById("team-selector-view").classList.add("is-hidden");
    document.getElementById("workspace-view").classList.remove("is-hidden");
    renderCurrentStep();
  }

  function openTeam(teamId) {
    const teams = window.TURMA_CONFIG.teams || {};
    const team = teams[teamId];
    if (!team) {
      window.C4B.UI.showToast("Equipe não encontrada nesta turma.", "err");
      return;
    }
    resetStepEditors();
    setDiagramFullscreen(false);
    currentTeam = team;
    currentModel = window.C4B.Storage.loadTeamModel(window.TURMA_CONFIG, team) ||
      window.C4B.Model.createEmptyModel(window.TURMA_CONFIG, team);
    window.C4B.Storage.saveModel(currentModel, window.TURMA_CONFIG);

    try {
      const url = new URL(window.location.href);
      url.searchParams.set("equipe", teamId);
      window.history.replaceState({}, "", url.toString());
    } catch (e) {}

    currentStepId = "project";
    renderWorkspace();
  }

  function openDemoProject() {
    const startDemo = function() {
      resetStepEditors();
      setDiagramFullscreen(false);
      const demoTeam = window.C4B.Demo.getDemoTeamDescriptor();
      currentTeam = demoTeam;
      currentModel = window.C4B.Demo.createDemoModel(window.TURMA_CONFIG);
      window.C4B.Storage.saveModel(currentModel, window.TURMA_CONFIG);
      currentStepId = "containers";
      renderWorkspace();
      window.C4B.UI.showToast("Projeto exemplo carregado.", "info");
    };

    if (currentTeam && !currentTeam.isDemo) {
      window.C4B.UI.openConfirmModal(
        "Abrir projeto exemplo",
        "O projeto exemplo será aberto em um ambiente separado e não altera os dados da sua equipe. Deseja abrir?",
        "Abrir exemplo",
        startDemo
      );
    } else {
      startDemo();
    }
  }

  function showTeamSelector() {
    resetStepEditors();
    setDiagramFullscreen(false);
    currentTeam = null;
    currentModel = null;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("equipe");
      window.history.replaceState({}, "", url.toString());
    } catch (e) {}

    document.getElementById("workspace-view").classList.add("is-hidden");
    document.getElementById("team-selector-view").classList.remove("is-hidden");
    document.getElementById("btn-header-pdf").classList.add("is-hidden");

    window.C4B.UI.renderTeamSelector(
      document.getElementById("team-selector-view"),
      window.TURMA_CONFIG,
      openTeam
    );
  }

  function bindGlobalEvents() {
    document.getElementById("brand-home-link").onclick = function(e) {
      e.preventDefault();
      showTeamSelector();
    };
    document.getElementById("btn-open-guide").onclick = window.C4B.Demo.openDidacticGuideModal;
    document.getElementById("btn-open-demo").onclick = openDemoProject;
    document.getElementById("btn-switch-team").onclick = showTeamSelector;
    document.getElementById("btn-header-pdf").onclick = function() {
      if (currentModel) window.C4B.PdfExport.generateAcademicPdf(currentModel);
    };

    document.getElementById("modal-close-btn").onclick = window.C4B.UI.closeModal;
    document.getElementById("app-modal").onclick = function(e) {
      if (e.target.id === "app-modal") window.C4B.UI.closeModal();
    };
    document.addEventListener("keydown", function(e) {
      if (e.key === "Escape") {
        window.C4B.UI.closeModal();
        const pane = document.getElementById("diagram-pane");
        if (pane && pane.classList.contains("is-fullscreen")) {
          setDiagramFullscreen(false);
        }
      }
    });

    document.getElementById("btn-zoom-in").onclick = window.C4B.DiagramEngine.zoomIn;
    document.getElementById("btn-zoom-out").onclick = window.C4B.DiagramEngine.zoomOut;
    document.getElementById("btn-zoom-fit").onclick = window.C4B.DiagramEngine.fit;
    document.getElementById("btn-layout-dir").onclick = function() {
      const dir = window.C4B.DiagramEngine.toggleDirection();
      document.getElementById("layout-dir-label").textContent = dir === "DOWN" ? "Vertical" : "Horizontal";
      refreshDiagramLive();
    };
    document.getElementById("btn-fullscreen").onclick = function() {
      const pane = document.getElementById("diagram-pane");
      if (!pane) return;
      setDiagramFullscreen(!pane.classList.contains("is-fullscreen"));
    };

    document.getElementById("btn-export-png").onclick = function() {
      const info = getActiveDiagramLevelAndOptions();
      if (currentModel && info.level) window.C4B.DiagramEngine.exportCurrentPng(currentModel, info.level, info.options);
    };
    document.getElementById("btn-export-svg").onclick = function() {
      const info = getActiveDiagramLevelAndOptions();
      if (currentModel && info.level) window.C4B.DiagramEngine.exportCurrentSvg(currentModel, info.level, info.options);
    };
    document.getElementById("btn-export-diagram-pdf").onclick = function() {
      const info = getActiveDiagramLevelAndOptions();
      if (currentModel && info.level) window.C4B.PdfExport.exportSingleDiagramPdf(currentModel, info.level, info.options);
    };

    document.getElementById("json-file-input").onchange = function(e) {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file || !currentModel) return;
      window.C4B.JsonManager.handleImportFile(file, currentModel, window.TURMA_CONFIG, currentTeam, function(imported) {
        resetStepEditors();
        currentModel = imported;
        renderWorkspace();
      });
    };
  }

  function init() {
    hydrateDocumentTitle();
    bindGlobalEvents();

    const params = new URLSearchParams(window.location.search);
    const eq = params.get("equipe");
    if (eq && window.TURMA_CONFIG.teams && window.TURMA_CONFIG.teams[eq]) {
      openTeam(eq);
    } else {
      showTeamSelector();
    }
  }

  return { init: init };
})();

document.addEventListener("DOMContentLoaded", function() {
  window.C4B.App.init();
});
