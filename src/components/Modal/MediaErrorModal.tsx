import { motion } from "framer-motion";
import { IconAlertTriangle, IconX } from "../Icons";
import { MediaErrorState } from "../../types";

interface MediaErrorModalProps {
  error: MediaErrorState;
  onDismiss: () => void;
}

export function MediaErrorModal({ error, onDismiss }: MediaErrorModalProps) {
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
        data-testid="media-error-backdrop"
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
          data-testid="media-error-content"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-3">
              <IconAlertTriangle className="w-5 h-5 text-accent-amber" />
              <h2 className="text-sm font-semibold text-text-primary">
                {error.title}
              </h2>
            </div>
            <button
              onClick={onDismiss}
              className="p-1 text-text-muted hover:text-text-primary transition-colors"
              data-testid="media-error-close"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            {error.errors.length === 1 ? (
              <div>
                {error.errors[0].fileName && (
                  <p className="text-sm font-medium text-text-primary mb-1">
                    {error.errors[0].fileName}
                  </p>
                )}
                <p className="text-sm text-text-secondary leading-relaxed">
                  {error.errors[0].message}
                </p>
                <p className="text-xs text-text-muted mt-2">
                  {error.errors[0].suggestion}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {error.errors.map((err, i) => (
                  <div
                    key={i}
                    className={i > 0 ? "pt-3 border-t border-border" : ""}
                  >
                    {err.fileName && (
                      <p className="text-sm font-medium text-text-primary mb-1">
                        {err.fileName}
                      </p>
                    )}
                    <p className="text-sm text-text-secondary leading-relaxed">
                      {err.message}
                    </p>
                    <p className="text-xs text-text-muted mt-1">
                      {err.suggestion}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end px-6 py-4 border-t border-border bg-bg-tertiary">
            <button
              onClick={onDismiss}
              className="btn btn-primary py-2 px-4"
              data-testid="media-error-dismiss"
            >
              Dismiss
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
