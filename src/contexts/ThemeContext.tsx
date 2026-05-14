import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";

type ThemeMode = "dark" | "light" | "auto";
export type TextSize = "x-small" | "small" | "default" | "large" | "x-large";

const TEXT_SIZE_MAP: Record<TextSize, number> = {
  "x-small": 10.5,
  small: 12,
  default: 14,
  large: 16,
  "x-large": 18,
};

const MOBILE_OFFSET = -1;
const MOBILE_BREAKPOINT = 640;

const LS_THEME_KEY = "ungate-theme";
const LS_TEXT_SIZE_KEY = "ungate-text-size";

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored !== null ? (stored as T) : fallback;
  } catch {
    return fallback;
  }
}

interface ThemeContextType {
  // Theme
  mode: ThemeMode;
  resolvedTheme: "dark" | "light";
  setMode: (mode: ThemeMode) => void;
  // Text size
  textSize: TextSize;
  setTextSize: (size: TextSize) => void;
  // Hidden visibility
  showHidden: boolean;
  setShowHidden: (show: boolean) => void;
  // Appearance modal
  appearanceModalOpen: boolean;
  setAppearanceModalOpen: (open: boolean) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}

function getSystemPreference(): "dark" | "light" {
  if (typeof window !== "undefined") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return "dark";
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() =>
    loadFromStorage<ThemeMode>(LS_THEME_KEY, "auto")
  );
  const [systemPreference, setSystemPreference] = useState<"dark" | "light">(
    getSystemPreference
  );
  const [textSize, setTextSizeState] = useState<TextSize>(() =>
    loadFromStorage<TextSize>(LS_TEXT_SIZE_KEY, "default")
  );
  // Hidden items visibility - always defaults to false (don't show hidden)
  const [showHidden, setShowHidden] = useState(false);
  // Appearance modal state
  const [appearanceModalOpen, setAppearanceModalOpen] = useState(false);

  // Listen for system preference changes
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const handleChange = (e: MediaQueryListEvent) => {
      setSystemPreference(e.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // Compute resolved theme
  const resolvedTheme = mode === "auto" ? systemPreference : mode;

  // Apply theme class to document
  useEffect(() => {
    const root = document.documentElement;

    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [resolvedTheme]);

  // Apply text size to document root, with mobile offset.
  // Sets BOTH the root font-size (for rem-based content like markdown headings and
  // Tailwind's named text-* classes) AND --text-scale (for the px-based design tokens
  // --text-2xs/xs/sm/base in globals.css). Both move together, so XS/S/M/L/XL scale
  // the entire UI proportionally — chat bodies, sidebar previews, buttons, labels.
  // M (default=14px) maps to scale=1; other sizes derive from the same ratio.
  const BASE_PX = TEXT_SIZE_MAP.default;
  useEffect(() => {
    const applySize = () => {
      const basePx = TEXT_SIZE_MAP[textSize];
      const isMobile = window.innerWidth < MOBILE_BREAKPOINT;
      const px = isMobile ? basePx + MOBILE_OFFSET : basePx;
      const root = document.documentElement;
      root.style.fontSize = `${px}px`;
      root.style.setProperty("--text-scale", String(px / BASE_PX));
    };

    applySize();

    window.addEventListener("resize", applySize);
    return () => window.removeEventListener("resize", applySize);
  }, [textSize, BASE_PX]);

  const handleSetMode = useCallback((newMode: ThemeMode) => {
    setModeState(newMode);
    try {
      localStorage.setItem(LS_THEME_KEY, newMode);
    } catch {
      // localStorage unavailable
    }
  }, []);

  const handleSetTextSize = useCallback((size: TextSize) => {
    setTextSizeState(size);
    try {
      localStorage.setItem(LS_TEXT_SIZE_KEY, size);
    } catch {
      // localStorage unavailable
    }
  }, []);

  const handleSetShowHidden = useCallback((show: boolean) => {
    setShowHidden(show);
  }, []);

  const handleSetAppearanceModalOpen = useCallback((open: boolean) => {
    setAppearanceModalOpen(open);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        mode,
        resolvedTheme,
        setMode: handleSetMode,
        textSize,
        setTextSize: handleSetTextSize,
        showHidden,
        setShowHidden: handleSetShowHidden,
        appearanceModalOpen,
        setAppearanceModalOpen: handleSetAppearanceModalOpen,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
