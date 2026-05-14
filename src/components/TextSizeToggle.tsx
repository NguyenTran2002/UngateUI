import { useTheme, TextSize } from "../contexts/ThemeContext";

const options: { value: TextSize; label: string }[] = [
  { value: "x-small", label: "XS" },
  { value: "small", label: "S" },
  { value: "default", label: "M" },
  { value: "large", label: "L" },
  { value: "x-large", label: "XL" },
];

export function TextSizeToggle() {
  const { textSize, setTextSize } = useTheme();

  return (
    <div className="flex items-center gap-0.5 p-0.5 bg-bg-tertiary border border-border rounded">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => setTextSize(option.value)}
          className={`
            px-2.5 py-1 text-[length:var(--text-xs)] font-medium uppercase tracking-wider
            transition-all duration-150 rounded-sm
            ${
              textSize === option.value
                ? "bg-bg-primary text-accent-cyan shadow-sm"
                : "text-text-muted hover:text-text-secondary"
            }
          `}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
