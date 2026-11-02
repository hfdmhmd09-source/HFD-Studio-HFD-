import React, { useEffect, useRef, useState } from 'react';

interface CommitSliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onCommit: (v: number) => void;
  className?: string;
  delay?: number;
  fill?: string;
  track?: string;
}

/**
 * Range slider that moves smoothly with LOCAL state and only pushes the value
 * to the (huge) parent state after the finger pauses/lifts. This stops App.tsx
 * from re-rendering on every pixel of drag, which is what froze page scrolling.
 */
export const CommitSlider = React.memo(
  ({ value, min, max, step, onCommit, className, delay = 120, fill, track }: CommitSliderProps) => {
    const [local, setLocal] = useState<number>(value);
    const pct = max > min ? ((local - min) / (max - min)) * 100 : 0;
    const timer = useRef<number | undefined>(undefined);
    const latest = useRef<number>(value);

    // Sync when parent changes the value (e.g. +/- buttons, preset load)
    useEffect(() => {
      setLocal(value);
      latest.current = value;
    }, [value]);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    const flush = () => {
      window.clearTimeout(timer.current);
      if (latest.current !== value) onCommit(latest.current);
    };

    return (
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={local}
        className={`hfd-range ${className || ''}`}
        style={{ touchAction: 'pan-y', '--p': `${pct}%`, '--fill': fill || '#3b82f6', '--track': track || '#e2e8f0' } as React.CSSProperties}
        onChange={(e) => {
          const v = parseFloat(e.target.value);
          latest.current = v;
          setLocal(v);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => onCommit(v), delay);
        }}
        onPointerUp={flush}
        onTouchEnd={flush}
        onKeyUp={flush}
        onBlur={flush}
      />
    );
  }
);
