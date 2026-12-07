import { formatTurnDate } from '../game/simulation';
import type { CampaignState, GameSettings, SaveSlotMeta, SaveSlotRecord } from '../types/game';
import { DEFAULT_GITHUB_RAW_URL } from './UpdateManager';

const SAVE_PREFIX = 'iktidar_golge_save_slot_';
const SETTINGS_KEY = 'iktidar_golge_settings_v1';
export const MAX_SAVE_SLOTS = 4;

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  sfxVolume: 0.65,
  musicEnabled: false,
  musicVolume: 0.35,
  notificationsEnabled: true,
  remoteBaseUrl: DEFAULT_GITHUB_RAW_URL,
};

export function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage write failures
  }
}

export function listSaveSlots(): (SaveSlotMeta | null)[] {
  const slots: (SaveSlotMeta | null)[] = [];
  for (let i = 1; i <= MAX_SAVE_SLOTS; i++) {
    try {
      const raw = localStorage.getItem(`${SAVE_PREFIX}${i}`);
      if (!raw) {
        slots.push(null);
        continue;
      }
      const parsed = JSON.parse(raw) as SaveSlotRecord;
      slots.push(parsed?.meta ?? null);
    } catch {
      slots.push(null);
    }
  }
  return slots;
}

export function saveCampaignToSlot(slotId: number, campaign: CampaignState): SaveSlotMeta {
  const player = campaign.countries[campaign.playerCountryId];
  const meta: SaveSlotMeta = {
    slotId,
    savedAt: new Date().toISOString(),
    countryId: campaign.playerCountryId,
    countryName: player?.name ?? campaign.playerCountryId,
    turn: campaign.turn,
    dateLabel: formatTurnDate(campaign.year, campaign.month),
    treasury: player?.treasury ?? 0,
    stability: player?.stability ?? 0,
    shadowInfluence: player?.shadowInfluence ?? 0,
    dataVersion: campaign.dataVersion,
  };

  const record: SaveSlotRecord = { meta, campaign };
  localStorage.setItem(`${SAVE_PREFIX}${slotId}`, JSON.stringify(record));
  return meta;
}

export function loadCampaignFromSlot(slotId: number): SaveSlotRecord | null {
  try {
    const raw = localStorage.getItem(`${SAVE_PREFIX}${slotId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveSlotRecord;
    if (!parsed || !parsed.campaign || !parsed.meta) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotId: number): void {
  try {
    localStorage.removeItem(`${SAVE_PREFIX}${slotId}`);
  } catch {
    // ignore
  }
}

export function hasAnySaveSlot(): boolean {
  return listSaveSlots().some((slot) => slot !== null);
}
