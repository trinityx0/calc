export type ScreenView = 'calculator' | 'gyro' | 'settings';

export type SurfaceMode = 'dark' | 'light';

export type KeycapPaletteId = 'neon' | 'cobalt' | 'emerald' | 'crimson';

export type KeycapShape = 'pill' | 'squircle' | 'block';

export type SoundProfile = 'mechanical' | 'marimba' | 'glass';

export type GyroSensitivity = 'gentle' | 'balanced' | 'reactive';

export type OperatorSymbol = '+' | '-' | '*' | '/';

export type ClickKind = 'digit' | 'op' | 'clear' | 'equals';

export interface HistoryItem {
  id: string;
  expr: string;
  result: string;
}

export interface TactileSettings {
  mode: SurfaceMode;
  palette: KeycapPaletteId;
  shape: KeycapShape;
  soundEnabled: boolean;
  soundProfile: SoundProfile;
  resultPopEnabled: boolean;
  commaGrouping: boolean;
  saveHistory: boolean;
  gyroEnabled: boolean;
  gyroSensitivity: GyroSensitivity;
  specularTracking: boolean;
}

export interface PaletteConfig {
  id: KeycapPaletteId;
  name: string;
  swatchPrimary: string;
  swatchSecondary: string;
  accentHexDark: string;
  accentHexLight: string;
  opStops: [string, string, string];
  opText: string;
  opShadowColor: string;
  eqStops: [string, string, string];
  eqText: string;
  eqShadowColor: string;
}
