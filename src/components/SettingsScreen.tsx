import React, { useRef, useState } from 'react';
import { PALETTES } from '../constants/themes';
import {
  KeycapPaletteId,
  KeycapShape,
  ScreenView,
  SoundProfile,
  SurfaceMode,
  TactileSettings,
} from '../types/calculator';
import { playTactileSound } from '../utils/audio';
import { getKeycapStyle } from '../utils/keycapStyles';

interface SettingsScreenProps {
  settings: TactileSettings;
  onUpdateSettings: (patch: Partial<TactileSettings>) => void;
  onResetDefaults: () => void;
  onNavigate: (screen: ScreenView) => void;
}

const PALETTE_ORDER: KeycapPaletteId[] = ['neon', 'cobalt', 'emerald', 'crimson'];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  onResetDefaults,
  onNavigate,
}) => {
  const [showSaved, setShowSaved] = useState<boolean>(false);
  const savedTimerRef = useRef<number | null>(null);

  const palette = PALETTES[settings.palette];
  const isDark = settings.mode === 'dark';
  const accentColor = isDark ? palette.accentHexDark : palette.accentHexLight;

  const flashSaved = () => {
    setShowSaved(true);
    if (savedTimerRef.current) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => setShowSaved(false), 1100);
  };

  const applySetting = (patch: Partial<TactileSettings>, soundKind: 'digit' | 'op' | 'clear' = 'digit') => {
    const nextSoundEnabled = patch.soundEnabled ?? settings.soundEnabled;
    const nextProfile = patch.soundProfile ?? settings.soundProfile;
    onUpdateSettings(patch);
    playTactileSound(soundKind, nextProfile, nextSoundEnabled);
    flashSaved();
  };

  const numPreviewStyle = getKeycapStyle({
    variant: 'num',
    mode: settings.mode,
    paletteId: settings.palette,
    shape: settings.shape,
  });

  const opPreviewStyle = getKeycapStyle({
    variant: 'op',
    mode: settings.mode,
    paletteId: settings.palette,
    shape: settings.shape,
  });

  const eqPreviewStyle = getKeycapStyle({
    variant: 'eq',
    mode: settings.mode,
    paletteId: settings.palette,
    shape: settings.shape,
  });

  return (
    <div className="min-h-screen w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface transition-colors">
      <div className="min-h-screen w-full max-w-md lg:max-w-4xl mx-auto flex flex-col gap-4 p-5 pb-8 lg:py-8 lg:px-8">
        {/* Contextual Header */}
        <header className="flex items-center justify-between gap-3 pt-1 pb-1">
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
                Settings
              </h1>
              <p className="font-body text-[14px] leading-5 text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                Theme &amp; tactile preferences
              </p>
            </div>
          </div>

          <span
            aria-live="polite"
            className={`px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low font-label text-[12px] font-medium transition-opacity duration-150 ${
              showSaved ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ color: accentColor }}
          >
            Saved
          </span>
        </header>

        <div className="flex flex-col lg:grid lg:grid-cols-2 lg:gap-8 lg:items-start gap-4">
          {/* Left Column on Desktop: Live 3D Preview + Reset */}
          <div className="flex flex-col gap-4 lg:sticky lg:top-8">
            <section aria-label="Live theme preview" className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-[16px] font-semibold leading-[22px]">
                  Live 3D preview
                </h2>
                <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {palette.name} · {isDark ? 'Black' : 'Light'}
                </span>
              </div>

              <div
                className="display-well rounded-[20px] border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-3 transition-colors"
                style={{ backgroundColor: isDark ? '#0B0F0C' : '#ECEEF1' }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-[13px] tabular-nums"
                    style={{ color: isDark ? '#94B890' : '#434655' }}
                  >
                    7 + 3
                  </span>
                  <span
                    className="font-display text-[28px] font-semibold tabular-nums"
                    style={{ color: isDark ? palette.accentHexDark : '#191C1E' }}
                  >
                    10
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      playTactileSound('digit', settings.soundProfile, settings.soundEnabled)
                    }
                    style={numPreviewStyle}
                    className="keycap-preview py-3.5 min-h-[54px] flex items-center justify-center font-display text-[28px] font-semibold cursor-pointer"
                  >
                    <span className="num-3d">7</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      playTactileSound('op', settings.soundProfile, settings.soundEnabled)
                    }
                    style={opPreviewStyle}
                    className="keycap-preview py-3.5 min-h-[54px] flex items-center justify-center font-headline text-[24px] font-semibold cursor-pointer"
                  >
                    <span>+</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      playTactileSound('equals', settings.soundProfile, settings.soundEnabled)
                    }
                    style={eqPreviewStyle}
                    className="keycap-preview py-3.5 min-h-[54px] flex items-center justify-center font-headline text-[24px] font-semibold cursor-pointer"
                  >
                    <span className="num-3d-on-color">=</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Theme Customization Card */}
            <section aria-label="Theme customization" className="flex flex-col gap-3">
              <h2 className="font-title text-[16px] font-semibold leading-[22px]">
                Theme customization
              </h2>

              <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-[16px] border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-col gap-4">
                {/* Surface Mode */}
                <div className="flex flex-col gap-2">
                  <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Surface mode
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'dark', label: 'Obsidian Black', icon: 'dark_mode' },
                        { id: 'light', label: 'Ceramic Light', icon: 'light_mode' },
                      ] as { id: SurfaceMode; label: string; icon: string }[]
                    ).map((m) => {
                      const active = settings.mode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => applySetting({ mode: m.id }, 'op')}
                          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-[10px] transition-colors cursor-pointer ${
                            active
                              ? 'border-2 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
                              : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                          style={active ? { borderColor: accentColor } : undefined}
                        >
                          <span
                            className="material-symbols-outlined text-[18px]"
                            style={active ? { color: accentColor } : undefined}
                            aria-hidden="true"
                          >
                            {m.icon}
                          </span>
                          <span className="font-body text-[14px] whitespace-nowrap">
                            {m.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Keycap Color Palette */}
                <div className="flex flex-col gap-2">
                  <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Keycap palette
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {PALETTE_ORDER.map((id) => {
                      const p = PALETTES[id];
                      const active = settings.palette === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => applySetting({ palette: id }, 'op')}
                          className={`flex items-center gap-2.5 p-2.5 rounded-[10px] text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-2 bg-light-surface-container-low dark:bg-dark-surface-container-low'
                              : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest'
                          }`}
                          style={active ? { borderColor: accentColor } : undefined}
                        >
                          <span className="flex items-center -space-x-1 shrink-0">
                            <span
                              className="w-4 h-4 rounded-full border border-light-surface-container-lowest dark:border-dark-surface-container-lowest"
                              style={{ backgroundColor: p.swatchPrimary }}
                            />
                            <span
                              className="w-4 h-4 rounded-full border border-light-surface-container-lowest dark:border-dark-surface-container-lowest"
                              style={{ backgroundColor: p.swatchSecondary }}
                            />
                          </span>
                          <span className="font-label text-[12px] font-medium whitespace-nowrap">
                            {p.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3D Keycap Shape */}
                <div className="flex flex-col gap-2">
                  <span className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    3D keycap shape
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'pill', label: 'Sphere' },
                        { id: 'squircle', label: 'Squircle' },
                        { id: 'block', label: 'Block' },
                      ] as { id: KeycapShape; label: string }[]
                    ).map((s) => {
                      const active = settings.shape === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => applySetting({ shape: s.id }, 'digit')}
                          className={`py-2 px-2 rounded-[10px] font-body text-[14px] text-center transition-colors cursor-pointer ${
                            active
                              ? 'border-2 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
                              : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                          style={active ? { borderColor: accentColor } : undefined}
                        >
                          {s.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column on Desktop: Sound & Motion + Display & History + Reset */}
          <div className="flex flex-col gap-4">
            {/* Sound & Tactile Feedback */}
            <section aria-label="Sound and tactile feedback" className="flex flex-col gap-3">
              <h2 className="font-title text-[16px] font-semibold leading-[22px]">
                Sound &amp; motion
              </h2>

              <ul className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-[16px] border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                <li className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="material-symbols-outlined text-[20px] shrink-0"
                      style={{ color: accentColor }}
                      aria-hidden="true"
                    >
                      volume_up
                    </span>
                    <div className="min-w-0">
                      <p className="font-body text-[14px] leading-5">Tactile key sound</p>
                      <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Synthesized click on every tap
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.soundEnabled}
                    label="Toggle tactile key sound"
                    activeBg={palette.eqStops[1]}
                    activeKnob={palette.eqText}
                    isDark={isDark}
                    onToggle={() => applySetting({ soundEnabled: !settings.soundEnabled })}
                  />
                </li>

                <li className="px-4 py-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center gap-3">
                    <span
                      className="material-symbols-outlined text-[20px]"
                      style={{ color: accentColor }}
                      aria-hidden="true"
                    >
                      graphic_eq
                    </span>
                    <span className="font-body text-[14px] leading-5">Sound profile</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'mechanical', label: 'Mechanical' },
                        { id: 'marimba', label: 'Marimba' },
                        { id: 'glass', label: 'Glass tap' },
                      ] as { id: SoundProfile; label: string }[]
                    ).map((sp) => {
                      const active = settings.soundProfile === sp.id;
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => applySetting({ soundProfile: sp.id })}
                          className={`py-2 px-2 rounded-[10px] font-label text-[12px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-2 bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
                              : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                          style={active ? { borderColor: accentColor } : undefined}
                        >
                          {sp.label}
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
                      animation
                    </span>
                    <div className="min-w-0">
                      <p className="font-body text-[14px] leading-5">Result pop animation</p>
                      <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Spring bounce when pressing =
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.resultPopEnabled}
                    label="Toggle result pop animation"
                    activeBg={palette.eqStops[1]}
                    activeKnob={palette.eqText}
                    isDark={isDark}
                    onToggle={() =>
                      applySetting({ resultPopEnabled: !settings.resultPopEnabled })
                    }
                  />
                </li>

                <li>
                  <button
                    type="button"
                    onClick={() => {
                      playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                      onNavigate('gyro');
                    }}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="material-symbols-outlined text-[20px] shrink-0"
                        style={{ color: accentColor }}
                        aria-hidden="true"
                      >
                        screen_rotation
                      </span>
                      <div className="min-w-0">
                        <p className="font-body text-[14px] leading-5">Gyroscope tilt mode</p>
                        <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Configure 3D motion &amp; gravity
                        </p>
                      </div>
                    </div>
                    <span
                      className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                      aria-hidden="true"
                    >
                      chevron_right
                    </span>
                  </button>
                </li>
              </ul>
            </section>

            {/* Display & History */}
            <section aria-label="Display and history" className="flex flex-col gap-3">
              <h2 className="font-title text-[16px] font-semibold leading-[22px]">
                Display &amp; history
              </h2>

              <ul className="bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-[16px] border border-light-outline-variant dark:border-dark-outline-variant divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                <li className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-body text-[14px] leading-5">Comma grouping</p>
                    <p className="font-mono text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                      Format 1300 as 1,300
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.commaGrouping}
                    label="Toggle comma grouping"
                    activeBg={palette.eqStops[1]}
                    activeKnob={palette.eqText}
                    isDark={isDark}
                    onToggle={() => applySetting({ commaGrouping: !settings.commaGrouping })}
                  />
                </li>

                <li className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-body text-[14px] leading-5">Save calculation history</p>
                    <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Keep recent expressions in drawer
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.saveHistory}
                    label="Toggle save calculation history"
                    activeBg={palette.eqStops[1]}
                    activeKnob={palette.eqText}
                    isDark={isDark}
                    onToggle={() => applySetting({ saveHistory: !settings.saveHistory })}
                  />
                </li>
              </ul>
            </section>

            {/* Isolated Reset Action */}
            <footer className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  onResetDefaults();
                  playTactileSound('clear', 'mechanical', true);
                  flashSaved();
                }}
                className="px-5 py-2.5 rounded-full text-light-error dark:text-dark-error hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low font-label text-[12px] font-medium transition-colors cursor-pointer"
              >
                Reset to default theme
              </button>
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ToggleSwitchProps {
  checked: boolean;
  label: string;
  activeBg: string;
  activeKnob: string;
  isDark: boolean;
  onToggle: () => void;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  label,
  activeBg,
  activeKnob,
  isDark,
  onToggle,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onToggle}
    className="relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors p-0.5"
    style={{
      backgroundColor: checked ? activeBg : isDark ? '#17201A' : '#D8DADD',
    }}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 rounded-full shadow-sm transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
      style={{
        backgroundColor: checked ? activeKnob : isDark ? '#94B890' : '#FFFFFF',
      }}
    />
  </button>
);
