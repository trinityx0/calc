import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PALETTES } from '../constants/themes';
import {
  HistoryItem,
  OperatorSymbol,
  ScreenView,
  TactileSettings,
} from '../types/calculator';
import { playTactileSound } from '../utils/audio';
import { getKeycapStyle, KeycapVariant } from '../utils/keycapStyles';
import { computeOperation, formatCalculatorNumber, OP_SYMBOLS } from '../utils/math';

interface CalculatorScreenProps {
  settings: TactileSettings;
  historyItems: HistoryItem[];
  onAddHistory: (item: HistoryItem) => void;
  onClearHistory: () => void;
  onToggleSound: () => void;
  onNavigate: (screen: ScreenView) => void;
  gyroTilt: { rx: number; ry: number };
}

interface KeyDef {
  id: string;
  label: string;
  variant: KeycapVariant;
  digit?: string;
  op?: OperatorSymbol;
  action?: 'clear' | 'sign' | 'percent' | 'decimal' | 'equals';
  colSpan?: number;
}

export const CalculatorScreen: React.FC<CalculatorScreenProps> = ({
  settings,
  historyItems,
  onAddHistory,
  onClearHistory,
  onToggleSound,
  onNavigate,
  gyroTilt,
}) => {
  const [currentInput, setCurrentInput] = useState<string>('1300');
  const [previousValue, setPreviousValue] = useState<string | null>(null);
  const [pendingOp, setPendingOp] = useState<OperatorSymbol | null>(null);
  const [shouldResetInput, setShouldResetInput] = useState<boolean>(true);
  const [lastExpression, setLastExpression] = useState<string>('1,248 + 52');

  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [shakeMode, setShakeMode] = useState<boolean>(false);
  const [resultPopKey, setResultPopKey] = useState<number>(0);
  const [shakingKeys, setShakingKeys] = useState<Record<string, number>>({});
  const [pointerTilts, setPointerTilts] = useState<Record<string, string>>({});
  const isPointerDownRef = useRef<boolean>(false);

  const palette = PALETTES[settings.palette];
  const isDark = settings.mode === 'dark';
  const accentColor = isDark ? palette.accentHexDark : palette.accentHexLight;

  const specularPos = useMemo(() => {
    if (!settings.gyroEnabled || !settings.specularTracking) {
      return { x: 32, y: 26 };
    }
    const lx = Math.max(14, Math.min(68, 32 + gyroTilt.rx * 1.1));
    const ly = Math.max(12, Math.min(62, 26 - gyroTilt.ry * 1.1));
    return { x: lx, y: ly };
  }, [settings.gyroEnabled, settings.specularTracking, gyroTilt]);

  const deckTransform = useMemo(() => {
    if (!settings.gyroEnabled) {
      return 'rotateX(4deg) rotateY(0deg)';
    }
    const rx = (4 + gyroTilt.ry * 0.45).toFixed(1);
    const ry = (gyroTilt.rx * 0.45).toFixed(1);
    return `rotateX(${rx}deg) rotateY(${ry}deg)`;
  }, [settings.gyroEnabled, gyroTilt]);

  useEffect(() => {
    const handleUp = () => {
      isPointerDownRef.current = false;
    };
    const handleDown = () => {
      isPointerDownRef.current = true;
    };
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointerdown', handleDown);
    return () => {
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointerdown', handleDown);
    };
  }, []);

  const triggerKeyShake = useCallback((id: string) => {
    setShakingKeys((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
    setTimeout(() => {
      setShakingKeys((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 430);
  }, []);

  const triggerWaveFromIndex = useCallback(
    (centerIdx: number, allIds: string[]) => {
      allIds.forEach((id, j) => {
        const dist = Math.abs(centerIdx - j);
        if (dist <= 4) {
          setTimeout(() => triggerKeyShake(id), dist * 24);
        }
      });
    },
    [triggerKeyShake]
  );

  const handleDigit = useCallback(
    (d: string) => {
      playTactileSound('digit', settings.soundProfile, settings.soundEnabled);
      setCurrentInput((prev) => {
        if (prev === 'Error' || shouldResetInput) {
          return d;
        }
        if (prev.replace('-', '').length >= 12) return prev;
        return prev === '0' ? d : prev + d;
      });
      setShouldResetInput(false);
    },
    [settings.soundEnabled, settings.soundProfile, shouldResetInput]
  );

  const handleDecimal = useCallback(() => {
    playTactileSound('digit', settings.soundProfile, settings.soundEnabled);
    setCurrentInput((prev) => {
      if (prev === 'Error' || shouldResetInput) {
        return '0.';
      }
      return prev.includes('.') ? prev : `${prev}.`;
    });
    setShouldResetInput(false);
  }, [settings.soundEnabled, settings.soundProfile, shouldResetInput]);

  const handleOperator = useCallback(
    (op: OperatorSymbol) => {
      playTactileSound('op', settings.soundProfile, settings.soundEnabled);
      if (currentInput === 'Error') return;
      if (pendingOp && !shouldResetInput && previousValue !== null) {
        const result = computeOperation(previousValue, currentInput, pendingOp);
        setCurrentInput(result);
        setPreviousValue(result === 'Error' ? null : result);
      } else {
        setPreviousValue(currentInput);
      }
      setPendingOp(op);
      setShouldResetInput(true);
    },
    [
      currentInput,
      pendingOp,
      previousValue,
      settings.soundEnabled,
      settings.soundProfile,
      shouldResetInput,
    ]
  );

  const handleEquals = useCallback(() => {
    playTactileSound('equals', settings.soundProfile, settings.soundEnabled);
    if (!pendingOp || previousValue === null || currentInput === 'Error') return;

    const expr = `${formatCalculatorNumber(previousValue, settings.commaGrouping)} ${OP_SYMBOLS[pendingOp]} ${formatCalculatorNumber(currentInput, settings.commaGrouping)}`;
    const result = computeOperation(previousValue, currentInput, pendingOp);

    setLastExpression(expr);
    setCurrentInput(result);
    if (result !== 'Error' && settings.saveHistory) {
      onAddHistory({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expr,
        result,
      });
    }
    setPreviousValue(null);
    setPendingOp(null);
    setShouldResetInput(true);
    if (settings.resultPopEnabled) {
      setResultPopKey((k) => k + 1);
    }
  }, [
    currentInput,
    onAddHistory,
    pendingOp,
    previousValue,
    settings.commaGrouping,
    settings.resultPopEnabled,
    settings.saveHistory,
    settings.soundEnabled,
    settings.soundProfile,
  ]);

  const handleClear = useCallback(() => {
    playTactileSound('clear', settings.soundProfile, settings.soundEnabled);
    if (currentInput !== '0' && !shouldResetInput) {
      setCurrentInput('0');
    } else {
      setCurrentInput('0');
      setPreviousValue(null);
      setPendingOp(null);
      setLastExpression('0');
    }
    setShouldResetInput(false);
  }, [currentInput, settings.soundEnabled, settings.soundProfile, shouldResetInput]);

  const handleSign = useCallback(() => {
    playTactileSound('op', settings.soundProfile, settings.soundEnabled);
    setCurrentInput((prev) => {
      if (prev === '0' || prev === 'Error') return prev;
      return prev.startsWith('-') ? prev.slice(1) : `-${prev}`;
    });
  }, [settings.soundEnabled, settings.soundProfile]);

  const handlePercent = useCallback(() => {
    playTactileSound('op', settings.soundProfile, settings.soundEnabled);
    setCurrentInput((prev) => {
      if (prev === 'Error') return prev;
      const val = parseFloat(prev) / 100;
      if (!Number.isFinite(val)) return 'Error';
      return String(parseFloat(val.toPrecision(10)));
    });
  }, [settings.soundEnabled, settings.soundProfile]);

  const handleBackspace = useCallback(() => {
    playTactileSound('clear', settings.soundProfile, settings.soundEnabled);
    setCurrentInput((prev) => {
      if (!shouldResetInput && prev.length > 1) {
        return prev.slice(0, -1);
      }
      return '0';
    });
  }, [settings.soundEnabled, settings.soundProfile, shouldResetInput]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === '.') {
        handleDecimal();
      } else if (e.key === '+' || e.key === '-' || e.key === '*' || e.key === '/') {
        handleOperator(e.key as OperatorSymbol);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Escape') {
        if (isDrawerOpen) setIsDrawerOpen(false);
        else handleClear();
      } else if (e.key === 'Backspace') {
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleBackspace,
    handleClear,
    handleDecimal,
    handleDigit,
    handleEquals,
    handleOperator,
    isDrawerOpen,
  ]);

  const clearLabel = currentInput !== '0' && !shouldResetInput ? 'C' : 'AC';

  const keys: KeyDef[] = useMemo(
    () => [
      { id: 'clear', label: clearLabel, variant: 'fn', action: 'clear' },
      { id: 'sign', label: '±', variant: 'fn', action: 'sign' },
      { id: 'percent', label: '%', variant: 'fn', action: 'percent' },
      { id: 'op-div', label: '÷', variant: 'op', op: '/' },
      { id: '7', label: '7', variant: 'num', digit: '7' },
      { id: '8', label: '8', variant: 'num', digit: '8' },
      { id: '9', label: '9', variant: 'num', digit: '9' },
      { id: 'op-mul', label: '×', variant: 'op', op: '*' },
      { id: '4', label: '4', variant: 'num', digit: '4' },
      { id: '5', label: '5', variant: 'num', digit: '5' },
      { id: '6', label: '6', variant: 'num', digit: '6' },
      { id: 'op-sub', label: '−', variant: 'op', op: '-' },
      { id: '1', label: '1', variant: 'num', digit: '1' },
      { id: '2', label: '2', variant: 'num', digit: '2' },
      { id: '3', label: '3', variant: 'num', digit: '3' },
      { id: 'op-add', label: '+', variant: 'op', op: '+' },
      { id: '0', label: '0', variant: 'num', digit: '0', colSpan: 2 },
      { id: 'decimal', label: '.', variant: 'num', action: 'decimal' },
      { id: 'equals', label: '=', variant: 'eq', action: 'equals' },
    ],
    [clearLabel]
  );

  const allKeyIds = useMemo(() => keys.map((k) => k.id), [keys]);

  const handleKeyPress = (key: KeyDef, idx: number) => {
    if (shakeMode) {
      triggerWaveFromIndex(idx, allKeyIds);
      playTactileSound('digit', settings.soundProfile, settings.soundEnabled);
      return;
    }

    triggerKeyShake(key.id);
    if (key.digit !== undefined) {
      handleDigit(key.digit);
    } else if (key.op !== undefined) {
      handleOperator(key.op);
    } else if (key.action === 'clear') {
      handleClear();
    } else if (key.action === 'sign') {
      handleSign();
    } else if (key.action === 'percent') {
      handlePercent();
    } else if (key.action === 'decimal') {
      handleDecimal();
    } else if (key.action === 'equals') {
      triggerWaveFromIndex(idx, allKeyIds);
      handleEquals();
    }
  };

  const toggleShakeMode = () => {
    const next = !shakeMode;
    setShakeMode(next);
    playTactileSound(next ? 'equals' : 'clear', settings.soundProfile, settings.soundEnabled);
    if (next) {
      allKeyIds.forEach((id, i) => {
        setTimeout(() => triggerKeyShake(id), i * 22);
      });
    }
  };

  const handleReuseHistory = (item: HistoryItem) => {
    playTactileSound('equals', settings.soundProfile, settings.soundEnabled);
    setCurrentInput(item.result);
    setLastExpression(item.expr);
    setPendingOp(null);
    setPreviousValue(null);
    setShouldResetInput(true);
    if (settings.resultPopEnabled) {
      setResultPopKey((k) => k + 1);
    }
    setIsDrawerOpen(false);
  };

  const formattedMain = formatCalculatorNumber(currentInput, settings.commaGrouping);
  const exprText =
    pendingOp && previousValue !== null
      ? `${formatCalculatorNumber(previousValue, settings.commaGrouping)} ${OP_SYMBOLS[pendingOp]}`
      : lastExpression;

  const latestHistory = historyItems[0];
  const lastCalcPreview = latestHistory
    ? `${latestHistory.expr} = ${formatCalculatorNumber(latestHistory.result, settings.commaGrouping)}`
    : 'No history yet';

  return (
    <div className="min-h-screen w-full bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface transition-colors">
      <div className="min-h-screen w-full max-w-md lg:max-w-5xl mx-auto lg:grid lg:grid-cols-[420px_1fr] lg:gap-10 lg:items-center lg:px-8 lg:py-8">
        {/* Primary TactileCalc Chassis (100% faithful to Stitch mobile canvas) */}
        <div className="min-h-screen lg:min-h-[760px] w-full flex flex-col justify-between p-5 lg:p-6 lg:rounded-3xl lg:border lg:border-light-outline-variant lg:dark:border-dark-outline-variant lg:bg-light-surface-container-low/60 lg:dark:bg-dark-surface-container-low/70 lg:shadow-2xl relative overflow-hidden">
          {/* Top Utility Bar */}
          <header className="flex items-center justify-between gap-2 pt-1 pb-3">
            <div className="flex items-center gap-2 shrink-0">
              <div
                className="w-8 h-8 rounded-[10px] flex items-center justify-center shadow-sm"
                style={{ backgroundColor: palette.eqStops[1], color: palette.eqText }}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  calculate
                </span>
              </div>
              <span className="font-title text-[16px] font-semibold leading-[22px] tracking-tight whitespace-nowrap">
                TactileCalc
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onToggleSound();
                  if (!settings.soundEnabled) {
                    playTactileSound('digit', settings.soundProfile, true);
                  }
                }}
                aria-pressed={settings.soundEnabled}
                className="inline-flex items-center gap-1.5 px-3 min-h-[40px] rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm active:translate-y-0.5 transition-transform duration-75 focus-visible:outline-none focus-visible:ring-2 whitespace-nowrap shrink-0 cursor-pointer"
                style={{ ['--tw-ring-color' as string]: accentColor }}
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  style={{ color: settings.soundEnabled ? accentColor : undefined }}
                  aria-hidden="true"
                >
                  {settings.soundEnabled ? 'volume_up' : 'volume_off'}
                </span>
                <span className="font-label text-[12px] font-medium leading-4">
                  {settings.soundEnabled ? 'Sound on' : 'Muted'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                  setIsDrawerOpen(true);
                }}
                aria-label="Open calculation history"
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm active:translate-y-0.5 transition-transform duration-75 focus-visible:outline-none focus-visible:ring-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  history
                </span>
                <span
                  className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full font-label text-[11px] font-semibold flex items-center justify-center tabular-nums"
                  style={{ backgroundColor: palette.eqStops[1], color: palette.eqText }}
                >
                  {historyItems.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                  onNavigate('settings');
                }}
                aria-label="Open settings"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm active:translate-y-0.5 transition-transform duration-75 focus-visible:outline-none focus-visible:ring-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  settings
                </span>
              </button>
            </div>
          </header>

          {/* Main Display & Keypad */}
          <main className="flex-1 flex flex-col justify-between gap-4">
            {/* Recessed 3D Display Well */}
            <section
              aria-label="Calculator display"
              className="display-well flex-1 bg-light-surface-container dark:bg-dark-surface-container rounded-[20px] border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col justify-between min-h-44"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                    setIsDrawerOpen(true);
                  }}
                  className="min-w-0 inline-flex items-center gap-1.5 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors cursor-pointer py-1"
                >
                  <span className="material-symbols-outlined text-[15px] shrink-0" aria-hidden="true">
                    receipt_long
                  </span>
                  <span className="font-mono text-[13px] leading-[18px] tabular-nums truncate">
                    {lastCalcPreview}
                  </span>
                </button>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={toggleShakeMode}
                    aria-pressed={shakeMode}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[12px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      shakeMode
                        ? 'border-transparent'
                        : 'bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border-light-outline-variant dark:border-dark-outline-variant'
                    }`}
                    style={
                      shakeMode
                        ? { backgroundColor: palette.eqStops[1], color: palette.eqText }
                        : undefined
                    }
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      vibration
                    </span>
                    <span className="font-label text-[12px] leading-4">
                      {shakeMode ? 'Shaking' : 'Shake'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                      onNavigate('gyro');
                    }}
                    aria-label="Open gyroscope tilt mode"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant border border-light-outline-variant dark:border-dark-outline-variant hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      screen_rotation
                    </span>
                  </button>

                  {pendingOp && (
                    <span
                      className="font-label text-[12px] font-semibold uppercase tracking-wider px-1"
                      style={{ color: accentColor }}
                    >
                      {OP_SYMBOLS[pendingOp]}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className="inline-flex items-center justify-center w-8 h-8 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      backspace
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 pt-4 overflow-hidden">
                <div className="font-mono text-[16px] font-medium leading-[22px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums min-h-6 text-right w-full overflow-x-auto whitespace-nowrap">
                  {exprText}
                </div>
                <div
                  key={resultPopKey}
                  className={`font-display tabular-nums num-3d-display text-right w-full overflow-x-auto whitespace-nowrap ${
                    formattedMain.length > 10
                      ? 'text-[28px] leading-[34px] font-semibold tracking-[-0.25px]'
                      : 'text-[36px] sm:text-[40px] leading-[46px] font-bold tracking-[-0.75px]'
                  } ${resultPopKey > 0 && settings.resultPopEnabled ? 'animate-result-pop' : ''}`}
                >
                  {formattedMain}
                </div>
              </div>
            </section>

            {/* Sculpted 4x5 3D Keypad */}
            <div className="keypad-3d-deck pb-2">
              <section
                aria-label="Calculator keypad"
                style={{ transform: deckTransform }}
                className="keypad-3d-grid bg-light-surface-container-low dark:bg-dark-surface-container-low rounded-[20px] border border-light-outline-variant dark:border-dark-outline-variant p-3 grid grid-cols-4 gap-3"
              >
                {keys.map((key, idx) => {
                  const isActiveOp = Boolean(
                    key.op && key.op === pendingOp && shouldResetInput
                  );
                  const isShaking = Boolean(shakingKeys[key.id]);
                  const style = getKeycapStyle({
                    variant: key.variant,
                    mode: settings.mode,
                    paletteId: settings.palette,
                    shape: settings.shape,
                    lightPos: specularPos,
                    isActive: isActiveOp,
                  });

                  const pointerTilt = pointerTilts[key.id];

                  return (
                    <button
                      key={key.id}
                      type="button"
                      onClick={() => handleKeyPress(key, idx)}
                      onPointerEnter={() => {
                        if (shakeMode && isPointerDownRef.current) {
                          triggerKeyShake(key.id);
                          playTactileSound('digit', settings.soundProfile, settings.soundEnabled);
                        }
                      }}
                      onPointerMove={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                        const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                        const tiltScale = shakeMode ? 22 : 14;
                        const rx = (-ny * tiltScale).toFixed(1);
                        const ry = (nx * tiltScale).toFixed(1);
                        setPointerTilts((prev) => ({
                          ...prev,
                          [key.id]: `translate3d(0, -3px, 16px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.04)`,
                        }));
                      }}
                      onPointerLeave={() => {
                        setPointerTilts((prev) => {
                          if (!prev[key.id]) return prev;
                          const next = { ...prev };
                          delete next[key.id];
                          return next;
                        });
                      }}
                      style={{
                        ...style,
                        transform: pointerTilt ?? undefined,
                      }}
                      className={`keycap-3d cursor-pointer py-4 min-h-[60px] flex items-center ${
                        key.colSpan === 2 ? 'col-span-2 justify-start px-6' : 'justify-center'
                      } ${isActiveOp ? 'is-active-op' : ''} ${isShaking ? 'is-shaking' : ''}`}
                    >
                      {key.variant === 'fn' && (
                        <span className="font-headline text-[18px] font-semibold leading-[22px] num-3d">
                          {key.label}
                        </span>
                      )}
                      {key.variant === 'num' && (
                        <span className="font-display text-[28px] font-semibold leading-[34px] tracking-[-0.25px] num-3d">
                          {key.label}
                        </span>
                      )}
                      {key.variant === 'op' && (
                        <span className="font-headline text-[24px] font-semibold leading-[30px]">
                          {key.label}
                        </span>
                      )}
                      {key.variant === 'eq' && (
                        <span className="font-headline text-[24px] font-semibold leading-[30px] num-3d-on-color">
                          {key.label}
                        </span>
                      )}
                    </button>
                  );
                })}
              </section>
            </div>
          </main>

          {/* Mobile & Chassis Slide-Up Calculation History Drawer */}
          <div
            className={`fixed inset-0 z-50 transition-opacity duration-200 ${
              isDrawerOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
            aria-hidden={!isDrawerOpen}
          >
            <div
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <div className="fixed inset-x-0 bottom-0 flex justify-center pointer-events-none">
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="history-drawer-title"
                className={`pointer-events-auto w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest text-light-on-surface dark:text-dark-on-surface rounded-t-[20px] border-t border-x border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-6 flex flex-col gap-3 max-h-[72vh] transition-transform duration-250 ease-out ${
                  isDrawerOpen ? 'translate-y-0' : 'translate-y-full'
                }`}
              >
                <div className="w-10 h-1 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant mx-auto mb-1" />

                <header className="flex items-center justify-between gap-3 pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
                  <div>
                    <h2
                      id="history-drawer-title"
                      className="font-title text-[16px] font-semibold leading-[22px]"
                    >
                      Calculation history
                    </h2>
                    <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Tap any result to reuse it
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        playTactileSound('clear', settings.soundProfile, settings.soundEnabled);
                        onClearHistory();
                      }}
                      className="px-3 py-1.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-error dark:text-dark-error font-label text-[12px] font-medium hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Clear history
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsDrawerOpen(false)}
                      aria-label="Close history"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  </div>
                </header>

                <div className="overflow-y-auto flex-1 pr-1">
                  {historyItems.length === 0 ? (
                    <div className="py-8 text-center">
                      <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        No calculations yet — tap any key to begin.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                      {historyItems.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleReuseHistory(item)}
                            className="w-full py-3 px-2 flex flex-col items-end gap-1 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low rounded-[10px] transition-colors text-right cursor-pointer"
                          >
                            <span className="font-mono text-[13px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                              {item.expr}
                            </span>
                            <span className="font-headline text-[24px] font-semibold leading-[30px] tabular-nums">
                              {formatCalculatorNumber(item.result, settings.commaGrouping)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>

        {/* Desktop Companion Panel (Visible on lg+ so 1440px viewports stay balanced and functional) */}
        <aside className="hidden lg:flex flex-col gap-6 h-[760px]">
          <section className="flex-1 bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest rounded-3xl border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-4 overflow-hidden">
            <header className="flex items-center justify-between pb-3 border-b border-light-outline-variant dark:border-dark-outline-variant">
              <div>
                <h2 className="font-headline text-[20px] font-semibold tracking-tight">
                  Calculation history
                </h2>
                <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Tap any expression to load it back into the display
                </p>
              </div>
              {historyItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTactileSound('clear', settings.soundProfile, settings.soundEnabled);
                    onClearHistory();
                  }}
                  className="px-3.5 py-2 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-error dark:text-dark-error font-label text-[12px] font-medium hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors whitespace-nowrap cursor-pointer"
                >
                  Clear history
                </button>
              )}
            </header>

            <div className="flex-1 overflow-y-auto pr-1">
              {historyItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-12">
                  <span
                    className="material-symbols-outlined text-[32px] text-light-on-surface-variant dark:text-dark-on-surface-variant"
                    aria-hidden="true"
                  >
                    receipt_long
                  </span>
                  <p className="font-body text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    No calculations yet — tap any key or use your keyboard to begin.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
                  {historyItems.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleReuseHistory(item)}
                        className="w-full py-3.5 px-3 flex items-center justify-between gap-4 hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low rounded-[12px] transition-colors cursor-pointer"
                      >
                        <span className="font-mono text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                          {item.expr}
                        </span>
                        <span
                          className="font-headline text-[24px] font-semibold tabular-nums"
                          style={{ color: accentColor }}
                        >
                          {formatCalculatorNumber(item.result, settings.commaGrouping)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Quick Studio Controls */}
          <section className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                onNavigate('gyro');
              }}
              className="p-5 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors text-left flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="material-symbols-outlined text-[24px] shrink-0"
                  style={{ color: accentColor }}
                  aria-hidden="true"
                >
                  screen_rotation
                </span>
                <div className="min-w-0">
                  <p className="font-title text-[15px] font-semibold truncate">Gyroscope tilt</p>
                  <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {settings.gyroEnabled ? `${settings.gyroSensitivity} · Active` : 'Paused'}
                  </p>
                </div>
              </div>
              <span
                className="material-symbols-outlined text-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTactileSound('op', settings.soundProfile, settings.soundEnabled);
                onNavigate('settings');
              }}
              className="p-5 rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors text-left flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="material-symbols-outlined text-[24px] shrink-0"
                  style={{ color: accentColor }}
                  aria-hidden="true"
                >
                  tune
                </span>
                <div className="min-w-0">
                  <p className="font-title text-[15px] font-semibold truncate">Theme & sound</p>
                  <p className="font-label text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                    {palette.name} · {settings.soundProfile}
                  </p>
                </div>
              </div>
              <span
                className="material-symbols-outlined text-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </button>
          </section>
        </aside>
      </div>
    </div>
  );
};
