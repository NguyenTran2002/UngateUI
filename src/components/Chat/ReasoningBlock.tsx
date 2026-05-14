import { useState, useEffect, useRef, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Markdown } from "../Markdown";

interface ReasoningBlockProps {
  content: string;
  isStreaming: boolean;
}

export const ReasoningBlock = memo(function ReasoningBlock({ content, isStreaming }: ReasoningBlockProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom while streaming and expanded
  useEffect(() => {
    if (isStreaming && isExpanded && contentRef.current) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [content, isStreaming, isExpanded]);

  if (!content) return null;

  return (
    <div className="reasoning-block mb-4">
      {/* Toggle Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          group flex items-center gap-2 w-full
          px-3 py-2
          bg-accent-sky-dim
          border border-accent-sky-border
          transition-all duration-200
          hover:border-accent-sky
          ${isExpanded ? "border-b-0" : ""}
        `}
      >
        {/* Thinking indicator */}
        <div className="flex items-center gap-2 min-w-0">
          {isStreaming ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-sky opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-sky"></span>
              </span>
              <span className="text-[length:var(--text-xs)] uppercase tracking-widest text-accent-sky thinking-pulse thinking-dots">
                Thinking
              </span>
            </>
          ) : (
            <>
              <svg
                className="w-3.5 h-3.5 text-accent-sky"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2a8 8 0 0 0-8 8c0 3.5 2.5 6.5 6 7.5V19h4v-1.5c3.5-1 6-4 6-7.5a8 8 0 0 0-8-8z" />
                <path d="M10 22h4" />
                <path d="M9 19v3" />
                <path d="M15 19v3" />
              </svg>
              <span className="text-[length:var(--text-xs)] uppercase tracking-widest text-accent-sky">
                View thinking
              </span>
            </>
          )}
        </div>

        {/* Chevron */}
        <motion.svg
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="w-4 h-4 text-accent-sky ml-auto shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </motion.svg>
      </button>

      {/* Expandable Content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div
              ref={contentRef}
              className={`
                reasoning-content
                bg-accent-sky-dim
                border border-t-0 border-accent-sky-border
                px-4 py-3
                max-h-[300px] overflow-y-auto
                text-[length:var(--text-sm)] leading-relaxed text-text-secondary
              `}
            >
              <Markdown content={content} />
              {isStreaming && (
                <span className="inline-block w-1.5 h-3 bg-accent-sky ml-0.5 animate-blink opacity-70" />
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
