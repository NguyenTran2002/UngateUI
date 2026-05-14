import { useCallback, useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";

interface SliderInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  animateValue?: boolean;
  disabled?: boolean;
  disabledTooltip?: string;
}

export function SliderInput({
  label,
  value,
  min,
  max,
  step,
  onChange,
  animateValue = false,
  disabled = false,
  disabledTooltip,
}: SliderInputProps) {
  const [localValue, setLocalValue] = useState(value.toString());
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync local value with prop
  useEffect(() => {
    setLocalValue(value.toString());
  }, [value]);

  const handleSliderChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = parseFloat(e.target.value);
      onChange(newValue);
    },
    [onChange]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setLocalValue(e.target.value);
    },
    []
  );

  const handleInputBlur = useCallback(() => {
    const parsed = parseFloat(localValue);
    if (!isNaN(parsed)) {
      const clamped = Math.max(min, Math.min(max, parsed));
      onChange(clamped);
      setLocalValue(clamped.toString());
    } else {
      setLocalValue(value.toString());
    }
  }, [localValue, min, max, value, onChange]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleInputBlur();
        inputRef.current?.blur();
      }
    },
    [handleInputBlur]
  );

  // Calculate percentage for styling
  const percentage = ((value - min) / (max - min)) * 100;

  return (
    <div
      className={`flex items-center gap-4 ${disabled ? "opacity-50" : ""}`}
      title={disabled ? disabledTooltip : undefined}
    >
      <label className="text-xs text-text-secondary flex-shrink-0 w-24">
        {label}
      </label>
      <div className="flex-1 flex items-center gap-3">
        <div className="flex-1 relative">
          <input
            type="range"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={handleSliderChange}
            disabled={disabled}
            className={`w-full h-1 bg-bg-tertiary rounded-full appearance-none
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-3
              [&::-webkit-slider-thumb]:h-3
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-accent-cyan
              [&::-webkit-slider-thumb]:shadow-[0_0_8px_rgba(34,211,238,0.5)]
              [&::-webkit-slider-thumb]:transition-shadow
              [&::-webkit-slider-thumb]:hover:shadow-[0_0_12px_rgba(34,211,238,0.7)]
              [&::-moz-range-thumb]:border-none
              [&::-moz-range-thumb]:w-3
              [&::-moz-range-thumb]:h-3
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:bg-accent-cyan
              ${disabled
                ? "cursor-not-allowed [&::-webkit-slider-thumb]:bg-text-muted [&::-webkit-slider-thumb]:shadow-none [&::-moz-range-thumb]:bg-text-muted"
                : "cursor-pointer [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:cursor-pointer"
              }`}
            style={{
              background: disabled
                ? "var(--bg-tertiary)"
                : `linear-gradient(to right, #22d3ee ${percentage}%, #18181b ${percentage}%)`,
            }}
          />
        </div>
        <motion.input
          ref={inputRef}
          type="text"
          value={localValue}
          onChange={handleInputChange}
          onBlur={handleInputBlur}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className={`w-20 input text-xs text-center py-1.5 px-2 ${disabled ? "cursor-not-allowed" : ""}`}
          animate={{
            color: animateValue
              ? ["var(--text-primary)", "var(--accent-cyan)", "var(--text-primary)"]
              : "var(--text-primary)",
          }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  );
}
