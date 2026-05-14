import { useState, useCallback, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { IconScissors, IconChevronRight, IconChevronDown, IconCrosshair } from "../Icons";

interface CompactAndForkModalProps {
  messageCount: number;
  onConfirm: (
    tailMessageCount: number,
    instructions?: string,
    headMessageCount?: number,
    nudgeReasoning?: boolean,
  ) => Promise<void>;
  onCancel: () => void;
  onSelectInConversation?: () => void;
  initialTailMessageCount?: number;
  initialHeadMessageCount?: number;
  initialInstructions?: string;
  autoStart?: boolean;
  nudgeReasoning?: boolean;
}

type ModalState = "configure" | "processing" | "error";

export function CompactAndForkModal({
  messageCount,
  onConfirm,
  onCancel,
  onSelectInConversation,
  initialTailMessageCount,
  initialHeadMessageCount,
  initialInstructions,
  autoStart,
  nudgeReasoning,
}: CompactAndForkModalProps) {
  const [tailMessageCount, setTailMessageCount] = useState(
    initialTailMessageCount ?? Math.min(6, Math.max(0, messageCount - 1)),
  );
  const [headMessageCount, setHeadMessageCount] = useState(initialHeadMessageCount ?? 0);
  const [instructions, setInstructions] = useState(initialInstructions ?? "");
  const [modalState, setModalState] = useState<ModalState>("configure");
  const [errorMessage, setErrorMessage] = useState("");
  const [showAdvanced, setShowAdvanced] = useState((initialHeadMessageCount ?? 0) > 0);

  const summarizedMessages = Math.max(0, messageCount - tailMessageCount - headMessageCount);
  const preservedMessages = Math.min(tailMessageCount, messageCount);
  // At least 1 message must remain in the middle to summarize.
  const maxHeadMessageCount = Math.max(0, messageCount - tailMessageCount - 1);

  const handleTailChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value);
      if (!isNaN(val) && val >= 0) {
        const newTail = Math.min(val, messageCount);
        setTailMessageCount(newTail);
        const newMaxHead = Math.max(0, messageCount - newTail - 1);
        setHeadMessageCount((prev) => Math.min(prev, newMaxHead));
      }
    },
    [messageCount],
  );

  const handleHeadChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const val = parseInt(e.target.value);
      if (!isNaN(val) && val >= 0) {
        setHeadMessageCount(Math.min(val, maxHeadMessageCount));
      }
    },
    [maxHeadMessageCount],
  );

  const handleConfirm = useCallback(async () => {
    setModalState("processing");
    setErrorMessage("");
    try {
      await onConfirm(
        tailMessageCount,
        instructions.trim() || undefined,
        headMessageCount > 0 ? headMessageCount : undefined,
        nudgeReasoning,
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setErrorMessage(message);
      setModalState("error");
    }
  }, [tailMessageCount, headMessageCount, instructions, onConfirm, nudgeReasoning]);

  const handleRetry = useCallback(() => {
    setModalState("configure");
    setErrorMessage("");
  }, []);

  // Auto-start compaction on mount when retrying after reasoning warning
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStarted.current) {
      autoStarted.current = true;
      handleConfirm();
    }
  }, [autoStart, handleConfirm]);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-50"
        onClick={modalState === "configure" ? onCancel : undefined}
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
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
            <IconScissors className="w-5 h-5 text-accent-cyan" />
            <h2 className="text-sm font-semibold text-text-primary">
              Compact and Fork
            </h2>
          </div>

          {/* Content */}
          {modalState === "configure" && (
            <div className="px-6 py-4 space-y-4">
              <p className="text-sm text-text-secondary leading-relaxed">
                This creates a new conversation with a condensed summary of the
                older messages and your most recent exchanges preserved
                word-for-word. The original conversation stays exactly as it is.
              </p>

              {/* Tail count input */}
              <div className="space-y-2">
                <label className="label block">
                  Recent messages to keep verbatim
                </label>
                <input
                  type="number"
                  min={0}
                  max={messageCount}
                  value={tailMessageCount}
                  onChange={handleTailChange}
                  className="input w-24 text-xs py-2"
                />
              </div>

              {/* Live info line */}
              <p className="text-xs text-text-muted">
                {headMessageCount > 0 && (
                  <>
                    <span className="text-accent-cyan">{headMessageCount}</span>
                    {headMessageCount === 1 ? " message" : " messages"} kept at start
                    {" · "}
                  </>
                )}
                <span className="text-accent-cyan">{summarizedMessages}</span>
                {summarizedMessages === 1 ? " message" : " messages"} will be summarized
                {" · "}
                <span className="text-accent-cyan">{preservedMessages}</span>
                {preservedMessages === 1 ? " message" : " messages"} kept at end
              </p>

              {/* Select in conversation */}
              {onSelectInConversation && (
                <button
                  type="button"
                  onClick={onSelectInConversation}
                  className="flex items-center gap-2 text-xs text-accent-cyan hover:text-text-primary transition-colors"
                >
                  <IconCrosshair className="w-3.5 h-3.5" />
                  Select boundaries in conversation
                </button>
              )}

              {/* Optional instructions */}
              <div className="space-y-2">
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="Optional: guide what the summary should focus on (e.g., 'preserve details about the database migration')"
                  className="input w-full h-20 resize-none text-xs"
                />
              </div>

              {/* Advanced section */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text-secondary transition-colors"
                >
                  {showAdvanced ? (
                    <IconChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <IconChevronRight className="w-3.5 h-3.5" />
                  )}
                  Advanced options
                </button>
                {showAdvanced && (
                  <div className="mt-3 space-y-3">
                    <p className="text-xs text-text-muted leading-relaxed">
                      Boundaries are at message granularity — you can place
                      head and tail anywhere between two adjacent messages.
                      Only the middle portion gets summarized.
                    </p>
                    <div className="space-y-2">
                      <label className="label block">
                        Opening messages to preserve verbatim
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={maxHeadMessageCount}
                        value={headMessageCount}
                        onChange={handleHeadChange}
                        className="input w-24 text-xs py-2"
                      />
                      <p className="text-xs text-text-muted">
                        Keep the first messages of the conversation unchanged.
                        These provide context for the summarization.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {modalState === "processing" && (
            <div className="px-6 py-8 flex flex-col items-center gap-4">
              {/* Spinner */}
              <div className="relative w-8 h-8">
                <div className="absolute inset-0 border-2 border-border rounded-full" />
                <div className="absolute inset-0 border-2 border-transparent border-t-accent-cyan rounded-full animate-spin" />
              </div>
              <p className="text-sm text-text-secondary text-center leading-relaxed">
                Compacting your conversation — this may take a minute or more for longer conversations.
              </p>
            </div>
          )}

          {modalState === "error" && (
            <div className="px-6 py-4 space-y-3">
              <div className="p-3 bg-status-error-dim border border-status-error text-sm text-status-error leading-relaxed">
                {errorMessage}
              </div>
            </div>
          )}

          {/* Actions */}
          {modalState === "configure" && (
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-border bg-bg-tertiary">
              <button onClick={onCancel} className="btn py-2 px-4">
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={summarizedMessages === 0}
                className="btn btn-primary py-2 px-4"
              >
                Compact and Fork
              </button>
            </div>
          )}

          {modalState === "error" && (
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-border bg-bg-tertiary">
              <button onClick={onCancel} className="btn py-2 px-4">
                Cancel
              </button>
              <button onClick={handleRetry} className="btn btn-primary py-2 px-4">
                Try Again
              </button>
            </div>
          )}

          {modalState === "processing" && (
            <div className="px-6 py-4 border-t border-border bg-bg-tertiary">
              {/* Empty footer to maintain consistent modal height */}
              <div className="h-[34px]" />
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
