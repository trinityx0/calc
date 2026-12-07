import { CSSProperties } from 'react';
import { PALETTES, SHAPE_RADII } from '../constants/themes';
import { KeycapPaletteId, KeycapShape, SurfaceMode } from '../types/calculator';

export type KeycapVariant = 'num' | 'fn' | 'op' | 'eq';

interface KeycapStyleOptions {
  variant: KeycapVariant;
  mode: SurfaceMode;
  paletteId: KeycapPaletteId;
  shape: KeycapShape;
  lightPos?: { x: number; y: number };
  isActive?: boolean;
}

export function getKeycapStyle({
  variant,
  mode,
  paletteId,
  shape,
  lightPos = { x: 32, y: 26 },
  isActive = false,
}: KeycapStyleOptions): CSSProperties {
  const palette = PALETTES[paletteId];
  const borderRadius = SHAPE_RADII[shape];
  const lx = `${Math.round(lightPos.x)}%`;
  const ly = `${Math.round(lightPos.y)}%`;
  const isDark = mode === 'dark';

  if (variant === 'op') {
    const [top, mid, bot] = palette.opStops;
    return {
      borderRadius,
      background: `radial-gradient(circle at ${lx} ${ly}, ${top} 0%, ${mid} 48%, ${bot} 100%)`,
      color: palette.opText,
      boxShadow: isActive
        ? `inset 0 2px 5px rgba(255, 255, 255, 0.35), 0 3px 10px ${palette.opShadowColor}`
        : `inset 0 3px 6px rgba(255, 255, 255, 0.45), inset -4px -6px 12px rgba(0, 0, 0, 0.45), 0 8px 18px ${palette.opShadowColor}`,
    };
  }

  if (variant === 'eq') {
    const [top, mid, bot] = palette.eqStops;
    return {
      borderRadius,
      background: `radial-gradient(circle at ${lx} ${ly}, ${top} 0%, ${mid} 48%, ${bot} 100%)`,
      color: palette.eqText,
      boxShadow: isActive
        ? `inset 0 2px 6px rgba(255, 255, 255, 0.45), 0 4px 12px ${palette.eqShadowColor}`
        : `inset 0 3px 6px rgba(255, 255, 255, 0.6), inset -4px -6px 12px rgba(0, 0, 0, 0.42), 0 10px 24px ${palette.eqShadowColor}`,
    };
  }

  if (variant === 'fn') {
    if (isDark) {
      return {
        borderRadius,
        background: `radial-gradient(circle at ${lx} ${ly}, #3A4A3D 0%, #1B241D 52%, #070A08 100%)`,
        color: '#E8FFE4',
        boxShadow:
          'inset 0 2px 4px rgba(232, 255, 228, 0.20), inset -4px -6px 12px rgba(0, 0, 0, 0.82), 0 8px 14px rgba(0, 0, 0, 0.72)',
      };
    }
    return {
      borderRadius,
      background: `radial-gradient(circle at ${lx} ${ly}, #FFFFFF 0%, #E6E8EB 55%, #CFD3DC 100%)`,
      color: '#191C1E',
      boxShadow:
        'inset 0 2px 4px rgba(255, 255, 255, 0.95), inset -3px -5px 10px rgba(25, 28, 30, 0.10), 0 6px 12px rgba(25, 28, 30, 0.14)',
    };
  }

  // 'num'
  if (isDark) {
    return {
      borderRadius,
      background: `radial-gradient(circle at ${lx} ${ly}, #2F4032 0%, #131A14 48%, #040605 100%)`,
      color: '#E8FFE4',
      boxShadow: `inset 0 2px 4px rgba(128, 255, 102, 0.20), inset -4px -6px 12px rgba(0, 0, 0, 0.85), 0 8px 14px rgba(0, 0, 0, 0.78), 0 0 12px ${palette.opShadowColor}`,
    };
  }

  return {
    borderRadius,
    background: `radial-gradient(circle at ${lx} ${ly}, #FFFFFF 0%, #F2F4F7 55%, #DFE3EA 100%)`,
    color: '#191C1E',
    boxShadow:
      'inset 0 2px 4px rgba(255, 255, 255, 0.98), inset -3px -5px 10px rgba(25, 28, 30, 0.08), 0 6px 12px rgba(25, 28, 30, 0.12)',
  };
}
