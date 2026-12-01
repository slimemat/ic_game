import { reactive, watch } from "vue";

const STORAGE_KEYS = {
  progress: "ic_game:python-blocks:progress:v1",
  tutorialSeen: "ic_game:python-blocks:tutorial-seen:v1",
  perceptions: "ic_game:python-blocks:perceptions:v1",
  records: "ic_game:python-blocks:records:v1",
  config: "ic_game:python-blocks:config:v1",
};

const MAX_RECORDS_PER_LEVEL = 5;

function safeStorage(action, fallback = undefined) {
  try {
    return action();
  } catch {
    return fallback;
  }
}

function readJson(key, fallback) {
  return safeStorage(() => {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  }, fallback);
}

function writeJson(key, value) {
  safeStorage(() => {
    window.localStorage.setItem(key, JSON.stringify(value));
  });
}

function removeKey(key) {
  safeStorage(() => {
    window.localStorage.removeItem(key);
  });
}

function readCompletedIds() {
  const data = readJson(STORAGE_KEYS.progress, []);
  return Array.isArray(data) ? data : [];
}

export const pythonBlocksProgress = {
  listar: readCompletedIds,

  marcar(id) {
    const current = readCompletedIds();
    if (current.includes(id)) return;
    writeJson(STORAGE_KEYS.progress, [...current, id]);
  },

  limpar() {
    removeKey(STORAGE_KEYS.progress);
    removeKey(STORAGE_KEYS.perceptions);
  },

  percepcoes() {
    return readJson(STORAGE_KEYS.perceptions, {});
  },

  registrarPercepcao(day, value) {
    const current = this.percepcoes();
    current[day] = value;
    writeJson(STORAGE_KEYS.perceptions, current);
  },

  tutorialVisto() {
    return safeStorage(
      () => window.localStorage.getItem(STORAGE_KEYS.tutorialSeen) === "1",
      false,
    );
  },

  marcarTutorialVisto() {
    safeStorage(() => {
      window.localStorage.setItem(STORAGE_KEYS.tutorialSeen, "1");
    });
  },
};

export const pythonBlocksRecords = {
  async registrar(levelId, { tempoMs, noPrazo }) {
    const all = readJson(STORAGE_KEYS.records, {});
    const entry = { tempoMs, noPrazo, data: Date.now() };
    const list = [...(all[levelId] || []), entry]
      .sort((a, b) => a.tempoMs - b.tempoMs)
      .slice(0, MAX_RECORDS_PER_LEVEL);
    all[levelId] = list;
    writeJson(STORAGE_KEYS.records, all);
    const index = list.indexOf(entry);
    return {
      posicao: index === -1 ? null : index + 1,
      recorde: index === 0,
    };
  },

  async listar(levelId) {
    return readJson(STORAGE_KEYS.records, {})[levelId] || [];
  },

  async listarTodos() {
    return readJson(STORAGE_KEYS.records, {});
  },

  async limpar() {
    writeJson(STORAGE_KEYS.records, {});
  },
};

const savedConfig = readJson(STORAGE_KEYS.config, null);
const prefersReducedMotion = safeStorage(
  () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  false,
);

export const pythonBlocksConfig = reactive({
  som: true,
  modoLivre: false,
  reduzirMovimento: prefersReducedMotion,
  ...(savedConfig || {}),
});

watch(
  pythonBlocksConfig,
  (value) => {
    writeJson(STORAGE_KEYS.config, value);
  },
  { deep: true },
);
