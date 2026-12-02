/* ==========================================================================
   Persistência Local Isolada (LocalStorage por Disciplina + Semestre + Turno + Equipe)
   ========================================================================== */

window.C4B = window.C4B || {};

window.C4B.Storage = (function() {
  function getTeamStorageKey(turmaCfg, teamId) {
    const cfg = turmaCfg || window.TURMA_CONFIG;
    const slug = window.C4B.Utils.slugify;
    const disc = slug(cfg.disciplineCode || cfg.discipline);
    const sem = slug(cfg.semester || "2026.2");
    const turno = slug(cfg.turmaKey || "geral");
    const eq = slug(teamId || "default");
    return window.C4B.Config.STORAGE_NAMESPACE + "__" + disc + "__" + sem + "__" + turno + "__" + eq;
  }

  function getDemoStorageKey(turmaCfg) {
    const cfg = turmaCfg || window.TURMA_CONFIG;
    const slug = window.C4B.Utils.slugify;
    return window.C4B.Config.STORAGE_NAMESPACE + "__DEMO__" + slug(cfg.disciplineCode || cfg.discipline) + "__" + slug(cfg.turmaKey);
  }

  function saveModel(model, turmaCfg) {
    if (!model || !model.meta) return false;
    try {
      model.meta.updatedAt = new Date().toISOString();
      const key = model.meta.isDemo
        ? getDemoStorageKey(turmaCfg)
        : getTeamStorageKey(turmaCfg, model.meta.teamId);
      localStorage.setItem(key, JSON.stringify(model));
      return true;
    } catch (err) {
      console.error("Erro ao salvar no LocalStorage:", err);
      return false;
    }
  }

  function loadTeamModel(turmaCfg, team) {
    if (!team) return null;
    const key = team.isDemo ? getDemoStorageKey(turmaCfg) : getTeamStorageKey(turmaCfg, team.id);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return window.C4B.Model.normalizeImportedModel(parsed, turmaCfg, team);
    } catch (err) {
      console.warn("Erro ao recuperar dados locais da equipe:", err);
      return null;
    }
  }

  function hasSavedData(turmaCfg, teamId, isDemo) {
    const key = isDemo ? getDemoStorageKey(turmaCfg) : getTeamStorageKey(turmaCfg, teamId);
    try {
      return Boolean(localStorage.getItem(key));
    } catch (e) {
      return false;
    }
  }

  function getSavedSummary(turmaCfg, teamId) {
    const key = getTeamStorageKey(turmaCfg, teamId);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return {
        updatedAt: parsed.meta && parsed.meta.updatedAt ? parsed.meta.updatedAt : null,
        containersCount: parsed.c4 && Array.isArray(parsed.c4.containers) ? parsed.c4.containers.length : 0,
        personsCount: parsed.c4 && Array.isArray(parsed.c4.persons) ? parsed.c4.persons.length : 0
      };
    } catch (e) {
      return null;
    }
  }

  function clearTeamData(turmaCfg, teamId, isDemo) {
    const key = isDemo ? getDemoStorageKey(turmaCfg) : getTeamStorageKey(turmaCfg, teamId);
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  }

  return {
    getTeamStorageKey: getTeamStorageKey,
    getDemoStorageKey: getDemoStorageKey,
    saveModel: saveModel,
    loadTeamModel: loadTeamModel,
    hasSavedData: hasSavedData,
    getSavedSummary: getSavedSummary,
    clearTeamData: clearTeamData
  };
})();
