import { motion } from "framer-motion";
import { IconAlertTriangle } from "../Icons";

interface ReasoningWarningModalProps {
  onDismiss: () => void;
  onDeleteAndRetry: () => void;
}

export function ReasoningWarningModal({
  onDismiss,
  onDeleteAndRetry,
}: ReasoningWarningModalProps) {
  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-50"
        onClick={onDismiss}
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
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
            <IconAlertTriangle className="w-5 h-5 text-accent-amber" />
            <h2 className="text-sm font-semibold text-text-primary">
              Compaction completed without reasoning
            </h2>
          </div>

          {/* Content */}
          <div className="px-6 py-4">
            <p className="text-sm text-text-secondary leading-relaxed">
              The model didn&apos;t use reasoning during compaction. This can
              happen when context is large — the summary quality may be reduced.
            </p>
            <p className="text-xs text-text-muted mt-2">
              You can dismiss this and keep the result, or delete and try again.
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-border bg-bg-tertiary">
            <button onClick={onDismiss} className="btn py-2 px-4">
              Dismiss
            </button>
            <button onClick={onDeleteAndRetry} className="btn btn-danger py-2 px-4">
              Delete and Try Again
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
