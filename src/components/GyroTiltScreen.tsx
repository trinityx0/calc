import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PALETTES } from '../constants/themes';
import {
  GyroSensitivity,
  ScreenView,
  TactileSettings,
} from '../types/calculator';
import { playTactileSound } from '../utils/audio';
import { getKeycapStyle, KeycapVariant } from '../utils/keycapStyles';

interface GyroTiltScreenProps {
  settings: TactileSettings;
  onUpdateSettings: (patch: Partial<TactileSettings>) => void;
  onNavigate: (screen: ScreenView) => void;
  onSyncTilt: (tilt: { rx: number; ry: number }) => void;
}

const ORB_ITEMS: { label: string; variant: KeycapVariant }[] = [
  { label: '7', variant: 'num' },
  { label: '8', variant: 'num' },
  { label: '9', variant: 'num' },
  { label: '×', variant: 'op' },
  { label: '4', variant: 'num' },
  { label: '5', variant: 'num' },
  { label: '6', variant: 'num' },
  { label: '=', variant: 'eq' },
];

export const GyroTiltScreen: React.FC<GyroTiltScreenProps> = ({
  settings,
  onUpdateSettings,
  onNavigate,
  onSyncTilt,
}) => {
  const [rawTilt, setRawTilt] = useState<{ rx: number; ry: number }>({ rx: -4, ry: 6 });
  const [calibratedBanner, setCalibratedBanner] = useState<boolean>(false);

  const palette = PALETTES[settings.palette];
  const isDark = settings.mode === 'dark';
  const accentColor = isDark ? palette.accentHexDark : palette.accentHexLight;

  const sensitivityFactor =
    settings.gyroSensitivity === 'gentle'
      ? 0.6
      : settings.gyroSensitivity === 'reactive'
        ? 1.5
        : 1.0;

  const scaledTilt = useMemo(() => {
    if (!settings.gyroEnabled) {
      return { rx: 0, ry: 0 };
    }
    const rx = Math.max(-22, Math.min(22, rawTilt.rx * sensitivityFactor));
    const ry = Math.max(-22, Math.min(22, rawTilt.ry * sensitivityFactor));
    return { rx, ry };
  }, [rawTilt, sensitivityFactor, settings.gyroEnabled]);

  useEffect(() => {
    onSyncTilt(scaledTilt);
  }, [onSyncTilt, scaledTilt]);

  useEffect(() => {
    if (!settings.gyroEnabled || typeof window === 'undefined' || !window.DeviceOrientationEvent) {
      return;
    }
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma !== null && e.beta !== null) {
        setRawTilt({
          rx: e.gamma * 0.6,
          ry: (e.beta - 45) * 0.5,
        });
      }
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [settings.gyroEnabled]);

  const requestOrientationPermissionIfNeeded = useCallback(async () => {
    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (DevOrient && typeof DevOrient.requestPermission === 'function') {
      try {
        await DevOrient.requestPermission();
      } catch {
        // Ignore if denied or unsupported in desktop browser
      }
    }
  }, []);

  const handleCalibrate = async () => {
    await requestOrientationPermissionIfNeeded();
    playTactileSound('op', settings.soundProfile, settings.soundEnabled);
    setRawTilt({ rx: 0, ry: 0 });
    setCalibratedBanner(true);
    setTimeout(() => setCalibratedBanner(false), 1200);
  };

  const handleToggleGyro = async () => {
    const next = !settings.gyroEnabled;
    if (next) {
      await requestOrientationPermissionIfNeeded();
      setRawTilt({ rx: 6, ry: -4 });
    }
    playTactileSound('digit', settings.soundProfile, settings.soundEnabled);
    onUpdateSettings({ gyroEnabled: next });
  };

  const handleToggleSpecular = () => {
    playTactileSound('digit', settings.soundProfile, settings.soundEnabled);
    onUpdateSettings({ specularTracking: !settings.specularTracking });
  };

  const handleSelectSensitivity = (mode: GyroSensitivity) => {
    playTactileSound('op', settings.soundProfile, settings.soundEnabled);
    onUpdateSettings({ gyroSensitivity: mode });
  };

  const specularPos = useMemo(() => {
    if (!settings.gyroEnabled || !settings.specularTracking) {
      return { x: 32, y: 26 };
    }
    return {
      x: Math.max(15, Math.min(65, 32 + scaledTilt.rx * 1.1)),
      y: Math.max(12, Math.min(60, 26 - scaledTilt.ry * 1.1)),
    };
  }, [scaledTilt, settings.gyroEnabled, settings.specularTracking]);

  const statusText = calibratedBanner
    ? 'Calibrated'
    : settings.gyroEnabled
      ? 'Live tilt active'
      : 'Tilt paused';

  return (
    <div className="min-h-screen w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface transition-colors">
      <div className="min-h-screen w-full max-w-md lg:max-w-4xl mx-auto flex flex-col justify-between gap-4 p-5 pb-6 lg:py-8 lg:px-8">
        {/* Contextual Header */}
        <header className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                onNavigate('calculator');
              }}
              aria-label="Back to calculator"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm active:translate-y-0.5 transition-transform duration-75 shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-[24px] font-semibold leading-[30px] tracking-[-0.25px] truncate">
                Gyroscope tilt
              </h1>
              <p className="font-body text-[14px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                3D motion &amp; gravity physics
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCalibrate}
              className="px-3.5 min-h-[40px] rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant font-label text-[12px] font-medium hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
              style={{ color: accentColor }}
            >
              Calibrate
            </button>
            <button
              type="button"
              onClick={() => {
                playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                onNavigate('settings');
              }}
              aria-label="Open settings"
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm active:translate-y-0.5 transition-transform duration-75 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                settings
              </span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 flex flex-col lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start gap-4">
          {/* Interactive 3D Gyroscope Arena */}
          <section aria-label="Interactive gyroscope tilt stage" className="flex flex-col gap-2">
            <div
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 36;
                const ny = ((e.clientY - rect.top) / rect.height - 0.5) * -30;
                setRawTilt({ rx: nx, ry: ny });
              }}
              onPointerLeave={() => {
                setRawTilt({ rx: 6, ry: -4 });
              }}
              className="gyro-stage bg-light-surface-container dark:bg-dark-surface-container rounded-[20px] border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-4 relative overflow-hidden touch-none"
            >
              {/* Telemetry Bar */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: settings.gyroEnabled ? accentColor : '#737686',
                    }}
                  />
                  <span
                    className="font-label text-[12px] font-medium"
                    style={{ color: settings.gyroEnabled ? accentColor : undefined }}
                  >
                    {statusText}
                  </span>
                </div>
                <div className="flex items-center gap-3 font-mono text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  <span>
                    X:{' '}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {Math.round(scaledTilt.ry)}°
                    </strong>
                  </span>
                  <span>
                    Y:{' '}
                    <strong className="text-light-on-surface dark:text-dark-on-surface">
                      {Math.round(scaledTilt.rx)}°
                    </strong>
                  </span>
                </div>
              </div>

              {/* 3D Tilting Sphere Cluster */}
              <div
                style={{
                  transform: `rotateX(${scaledTilt.ry.toFixed(1)}deg) rotateY(${scaledTilt.rx.toFixed(1)}deg)`,
                }}
                className="gyro-plate py-4 flex flex-col items-center gap-3"
              >
                {[0, 4].map((offset) => (
                  <div key={offset} className="grid grid-cols-4 gap-3 w-full">
                    {ORB_ITEMS.slice(offset, offset + 4).map((orb, i) => {
                      const idx = offset + i;
                      const shiftX = (scaledTilt.rx * 0.45).toFixed(1);
                      const shiftY = (-scaledTilt.ry * 0.45).toFixed(1);
                      const zLift = (idx % 4) * 3 + 6;
                      const orbStyle = getKeycapStyle({
                        variant: orb.variant,
                        mode: settings.mode,
                        paletteId: settings.palette,
                        shape: settings.shape,
                        lightPos: specularPos,
                      });

                      return (
                        <div
                          key={orb.label}
                          style={{
                            ...orbStyle,
                            transform: settings.gyroEnabled
                              ? `translate3d(${shiftX}px, ${shiftY}px, ${zLift}px)`
                              : 'translate3d(0px, 0px, 6px)',
                          }}
                          className="sphere-orb aspect-square flex items-center justify-center"
                        >
                          {orb.variant === 'num' && (
                            <span className="font-display text-[28px] font-semibold leading-[34px] num-3d">
                              {orb.label}
                            </span>
                          )}
                          {orb.variant === 'op' && (
                            <span className="font-headline text-[24px] font-semibold leading-[30px]">
                              {orb.label}
                            </span>
                          )}
                          {orb.variant === 'eq' && (
                            <span className="font-headline text-[24px] font-semibold leading-[30px] num-3d-on-color">
                              {orb.label}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Quick Tilt Simulator Bar */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Drag stage or test:
                </span>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: 'Left', rx: -18, ry: 8 },
                    { label: 'Flat', rx: 0, ry: 0 },
                    { label: 'Right', rx: 18, ry: -8 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        playTactileSound('digit', settings.soundProfile, settings.soundEnabled);
                        setRawTilt({ rx: preset.rx, ry: preset.ry });
                      }}
                      className="px-3 py-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface font-label text-[12px] font-medium hover:opacity-85 transition-opacity cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Motion Controls */}
          <section aria-label="Gyroscope controls" className="flex flex-col gap-3">
            <h2 className="font-title text-[16px] font-semibold leading-[22px]">
              Motion settings
            </h2>

            <ul className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-[16px] border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              <li className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="material-symbols-outlined text-[20px] shrink-0"
                    style={{ color: accentColor }}
                    aria-hidden="true"
                  >
                    screen_rotation
                  </span>
                  <div className="min-w-0">
                    <p className="font-body text-[14px] leading-5">Enable gyroscope tilt</p>
                    <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Tilt keypad &amp; spheres with device
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.gyroEnabled}
                  aria-label="Toggle gyroscope tilt"
                  onClick={handleToggleGyro}
                  className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors p-0.5"
                  style={{
                    backgroundColor: settings.gyroEnabled
                      ? palette.eqStops[1]
                      : isDark
                        ? '#17201A'
                        : '#D8DADD',
                  }}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
                      settings.gyroEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                    style={{
                      backgroundColor: settings.gyroEnabled
                        ? palette.eqText
                        : isDark
                          ? '#94B890'
                          : '#FFFFFF',
                    }}
                  />
                </button>
              </li>

              <li className="px-4 py-3.5 flex flex-col gap-2.5">
                <div className="flex items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[20px]"
                    style={{ color: accentColor }}
                    aria-hidden="true"
                  >
                    speed
                  </span>
                  <span className="font-body text-[14px] leading-5">Gravity sensitivity</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'gentle', label: 'Gentle' },
                      { id: 'balanced', label: 'Balanced' },
                      { id: 'reactive', label: 'Reactive' },
                    ] as const
                  ).map((opt) => {
                    const active = settings.gyroSensitivity === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleSelectSensitivity(opt.id)}
                        className={`py-2 px-2.5 rounded-[10px] font-label text-[12px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-2 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
                            : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                        style={active ? { borderColor: accentColor } : undefined}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </li>

              <li className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="material-symbols-outlined text-[20px] shrink-0"
                    style={{ color: accentColor }}
                    aria-hidden="true"
                  >
                    flare
                  </span>
                  <div className="min-w-0">
                    <p className="font-body text-[14px] leading-5">Specular light tracking</p>
                    <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Shift 3D sphere highlights on tilt
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.specularTracking}
                  aria-label="Toggle specular light tracking"
                  onClick={handleToggleSpecular}
                  className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors p-0.5"
                  style={{
                    backgroundColor: settings.specularTracking
                      ? palette.eqStops[1]
                      : isDark
                        ? '#17201A'
                        : '#D8DADD',
                  }}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
                      settings.specularTracking ? 'translate-x-5' : 'translate-x-0'
                    }`}
                    style={{
                      backgroundColor: settings.specularTracking
                        ? palette.eqText
                        : isDark
                          ? '#94B890'
                          : '#FFFFFF',
                    }}
                  />
                </button>
              </li>
            </ul>

            <div className="hidden lg:block pt-2">
              <button
                type="button"
                onClick={() => {
                  playTactileSound('equals', settings.soundProfile, settings.soundEnabled);
                  onNavigate('calculator');
                }}
                className="w-full py-3.5 rounded-full font-headline text-[18px] font-semibold flex items-center justify-center gap-2 shadow-lg active:translate-y-0.5 transition-transform duration-75 cursor-pointer"
                style={{ backgroundColor: palette.eqStops[1], color: palette.eqText }}
              >
                <span className="num-3d-on-color">Apply to calculator</span>
              </button>
            </div>
          </section>
        </main>

        {/* Mobile Primary CTA Footer */}
        <footer className="pt-1 lg:hidden">
          <button
            type="button"
            onClick={() => {
              playTactileSound('equals', settings.soundProfile, settings.soundEnabled);
              onNavigate('calculator');
            }}
            className="w-full py-3.5 rounded-full font-headline text-[18px] font-semibold flex items-center justify-center gap-2 shadow-lg active:translate-y-0.5 transition-transform duration-75 cursor-pointer"
            style={{ backgroundColor: palette.eqStops[1], color: palette.eqText }}
          >
            <span className="num-3d-on-color">Apply to calculator</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
