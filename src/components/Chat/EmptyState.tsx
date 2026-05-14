import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useApp } from "../../contexts/AppContext";
import { useResponsive } from "../../hooks/useResponsive";

// Badge component for ZDR/TEE indicators
function Badge({ type }: { type: string }) {
  const isZDR = type === "ZDR";
  const isTEE = type === "TEE";

  const label = isZDR
    ? "Zero Data Retention"
    : isTEE
      ? "Trusted Execution Environment"
      : type;

  return (
    <span
      className={`
        inline-flex items-center px-1.5 py-0.5 text-[length:var(--text-2xs)] font-semibold uppercase tracking-wider
        border
        ${isZDR ? "border-accent-cyan text-accent-cyan bg-accent-cyan-dim" : ""}
        ${isTEE ? "border-accent-amber text-accent-amber bg-accent-amber-dim" : ""}
      `}
    >
      {label}
    </span>
  );
}

// Typewriter sequence: type | delete | pause
type TypewriterAction =
  | { type: "type"; text: string }
  | { type: "delete"; count: number }
  | { type: "pause"; duration: number };

// Playful typewriter with backspace support
function TypewriterText({
  onComplete,
  charDelay = 40,
  deleteDelay = 30
}: {
  onComplete?: () => void;
  charDelay?: number;
  deleteDelay?: number;
}) {
  const [displayedText, setDisplayedText] = useState("");
  const [actionIndex, setActionIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);

  // The playful sequence: type most of it, hesitate, backspace, then finish confidently
  const sequence: TypewriterAction[] = [
    { type: "type", text: "All systems re" },
    { type: "pause", duration: 450 },
    { type: "delete", count: 2 },
    { type: "pause", duration: 300 },
    { type: "type", text: "ready" },
  ];

  useEffect(() => {
    if (actionIndex >= sequence.length) {
      onComplete?.();
      return;
    }

    const action = sequence[actionIndex];

    if (action.type === "pause") {
      const timeout = setTimeout(() => {
        setActionIndex(prev => prev + 1);
        setCharIndex(0);
      }, action.duration);
      return () => clearTimeout(timeout);
    }

    if (action.type === "type") {
      if (charIndex < action.text.length) {
        const timeout = setTimeout(() => {
          setDisplayedText(prev => prev + action.text[charIndex]);
          setCharIndex(prev => prev + 1);
        }, charDelay);
        return () => clearTimeout(timeout);
      } else {
        setActionIndex(prev => prev + 1);
        setCharIndex(0);
      }
    }

    if (action.type === "delete") {
      if (charIndex < action.count) {
        const timeout = setTimeout(() => {
          setDisplayedText(prev => prev.slice(0, -1));
          setCharIndex(prev => prev + 1);
        }, deleteDelay);
        return () => clearTimeout(timeout);
      } else {
        setActionIndex(prev => prev + 1);
        setCharIndex(0);
      }
    }
  }, [actionIndex, charIndex, charDelay, deleteDelay, onComplete]);

  return <>{displayedText}</>;
}

// Animation variants for staggered lines
const containerVariants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const lineVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: "easeOut" }
  },
};

export function EmptyState() {
  const { settings, getModelInfo } = useApp();
  const { isMobile } = useResponsive();
  const model = getModelInfo(settings.model_id);
  const [showTypewriter, setShowTypewriter] = useState(false);
  const [typewriterComplete, setTypewriterComplete] = useState(false);

  // Format numbers with commas
  const formatNumber = (num: number) => {
    return num.toLocaleString();
  };

  // Estimate words from tokens (1 token ≈ 0.75 words)
  const estimatedWords = Math.round(model.context_window * 0.75);

  // Estimate pages (average page ≈ 275 words)
  const estimatedPages = Math.round(estimatedWords / 275);

  // Estimate books (average book ≈ 75,000 words)
  const estimatedBooks = (estimatedWords / 75000).toFixed(1);

  // Reset animation when model changes
  useEffect(() => {
    setShowTypewriter(false);
    setTypewriterComplete(false);

    // Start typewriter after staggered lines complete (5 lines × 120ms stagger + 200ms animation)
    const timer = setTimeout(() => {
      setShowTypewriter(true);
    }, 5 * 120 + 200);
    return () => clearTimeout(timer);
  }, [settings.model_id]);

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8 max-w-full overflow-hidden">
      <motion.div
        key={settings.model_id}
        className="font-mono text-xs sm:text-sm text-text-muted space-y-1 max-w-full overflow-hidden"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div className="flex items-center gap-2" variants={lineVariants}>
          <span className="text-accent-cyan">&gt;</span>
          <span>New conversation initialized</span>
        </motion.div>
        <motion.div className="flex items-center gap-2" variants={lineVariants}>
          <span className="text-accent-cyan">&gt;</span>
          <span>
            Model: <span className="text-text-secondary">{model.display_name}</span>
          </span>
        </motion.div>
        <motion.div className="flex items-center gap-2" variants={lineVariants}>
          <span className="text-accent-cyan flex-shrink-0">&gt;</span>
          <span className="truncate">
            Context: <span className="text-text-secondary">{formatNumber(model.context_window)}</span> tokens
            {!isMobile && (
              <>
                {" "}~ <span className="text-text-secondary">{formatNumber(estimatedWords)}</span> words
                {" "}~ <span className="text-text-secondary">{formatNumber(estimatedPages)}</span> pages
                {" "}~ <span className="text-text-secondary">{estimatedBooks}</span> books
              </>
            )}
          </span>
        </motion.div>
        <motion.div className="flex items-center gap-2" variants={lineVariants}>
          <span className="text-accent-cyan">&gt;</span>
          <span>
            Provider: <span className="text-text-secondary">{model.provider_display}</span>
          </span>
        </motion.div>
        {model.badges.length > 0 && (
          <motion.div className="flex items-center gap-2" variants={lineVariants}>
            <span className="text-accent-cyan">&gt;</span>
            <span className="flex items-center gap-2">
              Privacy & Security:
              {model.badges.map((badge) => (
                <Badge key={badge} type={badge} />
              ))}
            </span>
          </motion.div>
        )}
        <motion.div
          className="flex items-center gap-2 mt-4"
          variants={lineVariants}
        >
          <span className="text-accent-cyan">&gt;</span>
          <span>
            {showTypewriter ? (
              <>
                <TypewriterText
                  onComplete={() => setTypewriterComplete(true)}
                />
                <span
                  className={`inline-block w-2 h-4 ml-0.5 bg-accent-cyan align-middle ${
                    typewriterComplete ? 'cursor-blink' : ''
                  }`}
                />
              </>
            ) : null}
          </span>
        </motion.div>
      </motion.div>
    </div>
  );
}
