// Versioned localStorage persistence for settings & future progression

const STORAGE_KEY = 'runehunters_save_v1';

const DEFAULT_SAVE = {
  version: 1,
  settings: {
    quality: 'hd',
    soundEnabled: true,
    lmbMode: 'attack',
  },
  progress: {
    selectedClass: 'knight',
    clearedBosses: {},
    bestTimes: {},
  },
};

function normalizeQuality(q) {
  if (q === 'hd' || q === 'pixel' || q === 'low') return q;
  if (q === 'high') return 'hd';
  if (q === 'medium') return 'pixel';
  return 'hd';
}

export function loadSave() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return structuredClone(DEFAULT_SAVE);
    const settings = {
      ...DEFAULT_SAVE.settings,
      ...(parsed.settings || {}),
    };
    settings.quality = normalizeQuality(settings.quality);
    return {
      version: 1,
      settings,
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
    current.settings.quality = normalizeQuality(current.settings.quality);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    return current;
  } catch {
    return loadSave();
  }
}
