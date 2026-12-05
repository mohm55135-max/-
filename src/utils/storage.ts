import { SaveData } from '../types/game';

const STORAGE_KEY = 'snake_stages_arabic_v1';

const DEFAULT_SAVE: SaveData = {
  unlockedStage: 1,
  totalBestScore: 0,
  stages: {},
  soundEnabled: true,
};

export function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      unlockedStage: typeof parsed.unlockedStage === 'number' ? Math.max(1, parsed.unlockedStage) : 1,
      totalBestScore: typeof parsed.totalBestScore === 'number' ? parsed.totalBestScore : 0,
      stages: parsed.stages && typeof parsed.stages === 'object' ? parsed.stages : {},
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

export function saveGameData(data: SaveData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota or storage restriction errors
  }
}
