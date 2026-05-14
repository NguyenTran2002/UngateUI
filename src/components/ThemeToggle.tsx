import { useTheme } from "../contexts/ThemeContext";

type ThemeMode = "dark" | "light" | "auto";

const options: { value: ThemeMode; label: string }[] = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
  { value: "auto", label: "Auto" },
];

export function ThemeToggle() {
  const { mode, setMode } = useTheme();

  return (
    <div className="flex items-center gap-0.5 p-0.5 bg-bg-tertiary border border-border rounded">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => setMode(option.value)}
          className={`
            px-2.5 py-1 text-[length:var(--text-xs)] font-medium uppercase tracking-wider
            transition-all duration-150 rounded-sm
            ${
              mode === option.value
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
