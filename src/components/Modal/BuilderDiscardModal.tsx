import { motion } from "framer-motion";
import { IconAlertTriangle } from "../Icons";

interface BuilderDiscardModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export function BuilderDiscardModal({
  onConfirm,
  onCancel,
}: BuilderDiscardModalProps) {
  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-50"
        onClick={onCancel}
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
          <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
            <IconAlertTriangle className="w-5 h-5 text-status-error" />
            <h2 className="text-sm font-semibold text-text-primary">
              Discard Built Conversation?
            </h2>
          </div>

          <div className="px-6 py-4">
            <p className="text-sm text-text-secondary leading-relaxed">
              You have an unsaved conversation being built. Navigating away will discard all added messages.
            </p>
          </div>

          <div className="flex justify-end gap-3 px-6 py-4 border-t border-border bg-bg-tertiary">
            <button onClick={onCancel} className="btn py-2 px-4">
              Cancel
            </button>
            <button onClick={onConfirm} className="btn btn-danger py-2 px-4">
              Discard
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
