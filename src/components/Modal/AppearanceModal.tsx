import { motion } from "framer-motion";
import { useTheme } from "../../contexts/ThemeContext";
import { IconX, IconPalette } from "../Icons";
import { ThemeToggle } from "../ThemeToggle";
import { TextSizeToggle } from "../TextSizeToggle";

export function AppearanceModal() {
  const { showHidden, setShowHidden, setAppearanceModalOpen } = useTheme();

  const handleClose = () => {
    setAppearanceModalOpen(false);
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-50"
        onClick={handleClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      >
        <div
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-sm"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-3">
              <IconPalette className="w-5 h-5 text-accent-cyan" />
              <h2 className="text-sm font-semibold text-text-primary">
                Appearance
              </h2>
            </div>
            <button
              onClick={handleClose}
              className="p-1 rounded hover:bg-bg-tertiary text-text-muted hover:text-text-primary transition-colors"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-5 space-y-6">
            {/* Theme section */}
            <div className="space-y-3">
              <label className="label text-text-secondary">Theme</label>
              <ThemeToggle />
            </div>

            {/* Divider */}
            <div className="border-t border-border" />

            {/* Text size section */}
            <div className="space-y-3">
              <label className="label text-text-secondary">Text Size</label>
              <TextSizeToggle />
            </div>

            {/* Divider */}
            <div className="border-t border-border" />

            {/* Show hidden toggle */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <label className="text-xs font-medium text-text-primary">
                  Show hidden items
                </label>
                <p className="text-[length:var(--text-xs)] text-text-muted">
                  Display hidden conversations and folders
                </p>
              </div>
              <button
                onClick={() => setShowHidden(!showHidden)}
                className={`
                  relative w-10 h-5 rounded-full transition-colors duration-200
                  ${showHidden ? "bg-accent-cyan" : "bg-bg-tertiary border border-border"}
                `}
              >
                <span
                  className={`
                    absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform duration-200
                    ${showHidden ? "translate-x-5 bg-bg-primary" : "translate-x-0 bg-text-muted"}
                  `}
                />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
