import { motion } from "framer-motion";
import { IconX, IconGlobe, IconAlertTriangle } from "../Icons";
import { ModelInfo } from "../../types";

interface SuperSearchConfirmModalProps {
  modelInfo: ModelInfo;
  onCancel: () => void;
  onConfirm: () => void;
}

const SHORT_CONTEXT_THRESHOLD = 100_000;

export function SuperSearchConfirmModal({
  modelInfo,
  onCancel,
  onConfirm,
}: SuperSearchConfirmModalProps) {
  const isShortContext = modelInfo.context_window < SHORT_CONTEXT_THRESHOLD;
  const contextK = Math.round(modelInfo.context_window / 1000);

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-[60]"
        onClick={onCancel}
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4"
      >
        <div
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <IconGlobe className="w-4 h-4 text-accent-emerald" />
              <h2 className="text-xs font-semibold uppercase tracking-widest text-text-primary">
                Enable SuperSearch?
              </h2>
            </div>
            <button
              onClick={onCancel}
              className="p-2 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-5 space-y-4">
            <p className="text-sm text-text-primary">
              SuperSearch removes the 5-query cap. The model decides how many searches to run (up to 50).
            </p>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-emerald mb-2">
                Pros
              </p>
              <ul className="text-xs text-text-secondary leading-relaxed space-y-1 list-disc pl-4">
                <li>Better coverage on multi-faceted or comparative questions</li>
                <li>Model isn't forced to drop relevant query angles</li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent-amber mb-2">
                Cons
              </p>
              <ul className="text-xs text-text-secondary leading-relaxed space-y-1 list-disc pl-4">
                <li>
                  <span className="text-text-primary font-medium">Costs more</span> — $0.005 per query, capped at 50 (max ~$0.25/turn)
                </li>
                <li>Slower — more results to fetch and read</li>
                <li>Larger search context consumes more of your model's window</li>
              </ul>
            </div>

            {isShortContext && (
              <div className="border border-accent-amber-border bg-accent-amber-dim px-3 py-2 flex gap-2">
                <IconAlertTriangle className="w-4 h-4 text-accent-amber flex-shrink-0 mt-0.5" />
                <p className="text-xs text-text-primary leading-relaxed">
                  <span className="font-medium">{modelInfo.short_name}</span> has a {contextK}K context window. SuperSearch can produce up to ~250K tokens of search context, which may overflow this model and cause the request to fail. Consider switching to a larger-context model first.
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border flex items-center gap-3">
            <button
              onClick={onCancel}
              className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-border text-text-secondary hover:border-border-bright hover:text-text-primary transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-accent-emerald text-accent-emerald hover:bg-accent-emerald-dim transition-colors"
            >
              Enable SuperSearch
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
