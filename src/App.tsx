/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { CalculatorScreen } from './components/CalculatorScreen';
import { GyroTiltScreen } from './components/GyroTiltScreen';
import { SettingsScreen } from './components/SettingsScreen';
import {
  DEFAULT_SETTINGS,
  HISTORY_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  loadStoredHistory,
  loadStoredSettings,
} from './constants/themes';
import { HistoryItem, ScreenView, TactileSettings } from './types/calculator';

export default function App() {
  const [screen, setScreen] = useState<ScreenView>('calculator');
  const [settings, setSettings] = useState<TactileSettings>(() => loadStoredSettings());
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(() => loadStoredHistory());
  const [gyroTilt, setGyroTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  useEffect(() => {
    const root = document.documentElement;
    if (settings.mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(historyItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [historyItems]);

  useEffect(() => {
    if (
      screen !== 'calculator' ||
      !settings.gyroEnabled ||
      typeof window === 'undefined' ||
      !window.DeviceOrientationEvent
    ) {
      return;
    }

    const sens =
      settings.gyroSensitivity === 'gentle'
        ? 0.6
        : settings.gyroSensitivity === 'reactive'
          ? 1.5
          : 1.0;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        const rx = Math.max(-22, Math.min(22, e.gamma * 0.6 * sens));
        const ry = Math.max(-22, Math.min(22, (e.beta - 45) * 0.5 * sens));
        setGyroTilt({ rx, ry });
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [screen, settings.gyroEnabled, settings.gyroSensitivity]);

  const handleUpdateSettings = useCallback((patch: Partial<TactileSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetDefaults = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setGyroTilt({ rx: 0, ry: 0 });
  }, []);

  const handleAddHistory = useCallback((item: HistoryItem) => {
    setHistoryItems((prev) => [item, ...prev].slice(0, 25));
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistoryItems([]);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  if (screen === 'gyro') {
    return (
      <GyroTiltScreen
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onNavigate={setScreen}
        onSyncTilt={setGyroTilt}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <SettingsScreen
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onResetDefaults={handleResetDefaults}
        onNavigate={setScreen}
      />
    );
  }

  return (
    <CalculatorScreen
      settings={settings}
      historyItems={historyItems}
      onAddHistory={handleAddHistory}
      onClearHistory={handleClearHistory}
      onToggleSound={handleToggleSound}
      onNavigate={setScreen}
      gyroTilt={gyroTilt}
    />
  );
}
