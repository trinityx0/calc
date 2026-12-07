import {
  HistoryItem,
  KeycapPaletteId,
  KeycapShape,
  PaletteConfig,
  TactileSettings,
} from '../types/calculator';

export const PALETTES: Record<KeycapPaletteId, PaletteConfig> = {
  neon: {
    id: 'neon',
    name: 'Neon Green',
    swatchPrimary: '#39FF14',
    swatchSecondary: '#060807',
    accentHexDark: '#39FF14',
    accentHexLight: '#15803D',
    opStops: ['#7BFF5C', '#24D613', '#0A4D04'],
    opText: '#020F00',
    opShadowColor: 'rgba(36, 214, 19, 0.34)',
    eqStops: ['#B4FFA3', '#39FF14', '#107A00'],
    eqText: '#041A00',
    eqShadowColor: 'rgba(57, 255, 20, 0.46)',
  },
  cobalt: {
    id: 'cobalt',
    name: 'Cobalt & Amber',
    swatchPrimary: '#004AC6',
    swatchSecondary: '#FE932C',
    accentHexDark: '#60A5FA',
    accentHexLight: '#004AC6',
    opStops: ['#FFB86B', '#FE932C', '#904D00'],
    opText: '#431F00',
    opShadowColor: 'rgba(254, 147, 44, 0.34)',
    eqStops: ['#5B9BFF', '#004AC6', '#002770'],
    eqText: '#FFFFFF',
    eqShadowColor: 'rgba(0, 74, 198, 0.44)',
  },
  emerald: {
    id: 'emerald',
    name: 'Pine & Coral',
    swatchPrimary: '#15803D',
    swatchSecondary: '#FB7185',
    accentHexDark: '#4ADE80',
    accentHexLight: '#15803D',
    opStops: ['#FDA4AF', '#FB7185', '#9F1239'],
    opText: '#4C0519',
    opShadowColor: 'rgba(251, 113, 133, 0.34)',
    eqStops: ['#4ADE80', '#15803D', '#0A4721'],
    eqText: '#FFFFFF',
    eqShadowColor: 'rgba(21, 128, 61, 0.44)',
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson & Gold',
    swatchPrimary: '#BE123C',
    swatchSecondary: '#F59E0B',
    accentHexDark: '#FB7185',
    accentHexLight: '#BE123C',
    opStops: ['#FCD34D', '#F59E0B', '#92400E'],
    opText: '#451A03',
    opShadowColor: 'rgba(245, 158, 11, 0.34)',
    eqStops: ['#FB7185', '#BE123C', '#6B0820'],
    eqText: '#FFFFFF',
    eqShadowColor: 'rgba(190, 18, 60, 0.44)',
  },
};

export const SHAPE_RADII: Record<KeycapShape, string> = {
  pill: '9999px',
  squircle: '18px',
  block: '10px',
};

export const DEFAULT_SETTINGS: TactileSettings = {
  mode: 'dark',
  palette: 'neon',
  shape: 'pill',
  soundEnabled: true,
  soundProfile: 'mechanical',
  resultPopEnabled: true,
  commaGrouping: true,
  saveHistory: true,
  gyroEnabled: true,
  gyroSensitivity: 'balanced',
  specularTracking: true,
};

export const INITIAL_HISTORY: HistoryItem[] = [
  { id: 'seed-1', expr: '1,248 + 52', result: '1300' },
  { id: 'seed-2', expr: '1,250 × 0.18', result: '225' },
  { id: 'seed-3', expr: '960 ÷ 12', result: '80' },
];

export const SETTINGS_STORAGE_KEY = 'tactilecalc_settings_v1';
export const HISTORY_STORAGE_KEY = 'tactilecalc_history_v1';

export function loadStoredSettings(): TactileSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<TactileSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function loadStoredHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return INITIAL_HISTORY;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_HISTORY;
    return parsed.filter(
      (item): item is HistoryItem =>
        Boolean(item && typeof item.expr === 'string' && typeof item.result === 'string')
    );
  } catch {
    return INITIAL_HISTORY;
  }
}
