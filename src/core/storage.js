// Versioned localStorage persistence for settings & future progression

const STORAGE_KEY = 'runehunters_save_v1';

const DEFAULT_SAVE = {
  version: 1,
  settings: {
    quality: 'high',
    soundEnabled: true,
    lmbMode: 'attack',
  },
  progress: {
    selectedClass: 'knight',
    clearedBosses: {},
    bestTimes: {},
  },
};

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_SAVE);
    return {
      version: 1,
      settings: {
        ...DEFAULT_SAVE.settings,
        ...(parsed.settings || {}),
      },
      progress: {
        ...DEFAULT_SAVE.progress,
        ...(parsed.progress || {}),
      },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function saveSettings(partial) {
  try {
    const current = loadSave();
    current.settings = { ...current.settings, ...partial };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    return current;
  } catch {
    return loadSave();
  }
}
