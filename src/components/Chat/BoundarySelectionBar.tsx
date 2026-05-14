import { useEffect } from "react";
import { motion } from "framer-motion";
import { IconScissors } from "../Icons";

interface BoundarySelectionBarProps {
  headMessages: number;
  summarizedMessages: number;
  tailMessages: number;
  canConfirm: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function BoundarySelectionBar({
  headMessages,
  summarizedMessages,
  tailMessages,
  canConfirm,
  onConfirm,
  onCancel,
}: BoundarySelectionBarProps) {
  // Escape key cancels selection mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 20, opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="border-t border-border bg-bg-secondary px-4 sm:px-6 py-3"
    >
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
        {/* Zone summary */}
        <div className="flex-1 flex items-center gap-1 text-xs text-text-muted flex-wrap justify-center sm:justify-start">
          <IconScissors className="w-3.5 h-3.5 text-accent-cyan mr-1" />
          <span>Click between messages to set boundaries</span>
          {(headMessages > 0 || tailMessages > 0) && (
            <>
              <span className="mx-1">—</span>
              {headMessages > 0 && (
                <>
                  <span className="text-accent-cyan">{headMessages}</span>
                  <span>{headMessages === 1 ? " message" : " messages"} kept at start</span>
                  <span className="mx-1">&middot;</span>
                </>
              )}
              <span className="text-text-secondary">{summarizedMessages}</span>
              <span>{summarizedMessages === 1 ? " message" : " messages"} summarized</span>
              {tailMessages > 0 && (
                <>
                  <span className="mx-1">&middot;</span>
                  <span className="text-accent-cyan">{tailMessages}</span>
                  <span>{tailMessages === 1 ? " message" : " messages"} kept at end</span>
                </>
              )}
            </>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button onClick={onCancel} className="btn py-1.5 px-3 text-xs">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!canConfirm}
            className="btn btn-primary py-1.5 px-3 text-xs"
          >
            Confirm
          </button>
        </div>
      </div>
    </motion.div>
  );
}
