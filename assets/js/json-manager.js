/* ==========================================================================
   Importação, Exportação e Validação de Backup JSON
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.JsonManager = (function() {
  function exportJson(model) {
    if (!model) return;
    const slug = window.C4B.Utils.slugify;
    const fname = [
      "C4Model",
      slug(model.meta.disciplineCode || model.meta.discipline),
      slug(model.meta.turmaKey),
      slug(model.meta.teamId || "Demo"),
      slug(model.project.name || "Projeto")
    ].join("-") + ".json";

    const payload = JSON.stringify(model, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
    window.C4B.UI.showToast("Backup JSON exportado: " + fname, "ok");
  }

  function validateJsonStructure(parsed) {
    if (!parsed || typeof parsed !== "object") {
      return { valid: false, reason: "O arquivo não contém um objeto JSON válido." };
    }
    if (!parsed.c4 || typeof parsed.c4 !== "object") {
      return { valid: false, reason: "Estrutura C4 ausente no arquivo JSON (campo 'c4' não encontrado)." };
    }
    if (!parsed.project || typeof parsed.project !== "object") {
      return { valid: false, reason: "Dados do projeto ausentes no arquivo JSON (campo 'project' não encontrado)." };
    }
    return { valid: true };
  }

  function handleImportFile(file, currentModel, turmaCfg, currentTeam, onImported) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(evt) {
      try {
        const parsed = JSON.parse(String(evt.target.result || ""));
        const check = validateJsonStructure(parsed);
        if (!check.valid) {
          window.C4B.UI.showToast(check.reason, "err");
          return;
        }

        const fileTeamId = parsed.meta && parsed.meta.teamId ? parsed.meta.teamId : "";
        const fileDisc = parsed.meta && parsed.meta.discipline ? parsed.meta.discipline : "";
        const sameTeam = !fileTeamId || !currentTeam || fileTeamId === currentTeam.id;

        let msg = "A importação substituirá os dados atuais desta equipe salvos neste navegador. Deseja continuar?";
        if (!sameTeam) {
          msg = "Atenção: este arquivo JSON foi exportado originalmente da equipe \"" + fileTeamId +
            "\" (" + (fileDisc || "outra turma") + "), mas você está na equipe \"" + currentTeam.id +
            "\". Se confirmar, apenas os diagramas e decisões serão importados, mantendo a identificação oficial da equipe atual. Deseja continuar?";
        }

        window.C4B.UI.openConfirmModal(
          "Confirmar Importação de JSON",
          msg,
          "Importar e Substituir",
          function() {
            const normalized = window.C4B.Model.normalizeImportedModel(parsed, turmaCfg, currentTeam);
            window.C4B.Storage.saveModel(normalized, turmaCfg);
            window.C4B.UI.showToast("Dados importados com sucesso! Identificadores preservados.", "ok");
            onImported(normalized);
          }
        );
      } catch (err) {
        window.C4B.UI.showToast("Erro ao ler o arquivo JSON. Verifique se o arquivo não está corrompido.", "err");
      }
    };
    reader.readAsText(file, "UTF-8");
  }

  return {
    exportJson: exportJson,
    handleImportFile: handleImportFile
  };
})();
