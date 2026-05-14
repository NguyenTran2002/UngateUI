import { useState, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SearchData } from "../../types";
import { IconExternalLink } from "../Icons";

interface SourcesListProps {
  searchData: SearchData;
}

function extractDomain(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export const SourcesList = memo(function SourcesList({ searchData }: SourcesListProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const sourceCount = searchData.results.length;
  const queryCount = searchData.queries.length;

  if (sourceCount === 0) return null;

  return (
    <div className="mt-2">
      {/* Collapsed summary bar */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          group flex items-center gap-3 sm:gap-4 w-full
          px-3 sm:px-4 py-3
          bg-bg-tertiary border border-border
          text-[length:var(--text-xs)]
          transition-colors duration-150
          hover:border-[var(--accent-emerald-border)]
          ${isExpanded ? "border-b-0" : ""}
        `}
      >
        {/* Globe icon */}
        <svg
          className="w-3.5 h-3.5 text-[var(--accent-emerald)] shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
          <path d="M2 12h20" />
        </svg>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex flex-col gap-0.5 text-left">
            <span className="text-text-muted uppercase tracking-widest">Sources</span>
            <span className="text-[var(--accent-emerald)] font-medium glow-emerald">
              {sourceCount}
            </span>
          </div>

          {queryCount > 0 && (
            <div className="flex flex-col gap-0.5 text-left">
              <span className="text-text-muted uppercase tracking-widest">Queries</span>
              <span className="text-[var(--accent-emerald)] font-medium glow-emerald">
                {queryCount}
              </span>
            </div>
          )}
        </div>

        {/* Chevron */}
        <motion.svg
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="w-4 h-4 text-text-muted ml-auto shrink-0"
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

      {/* Expandable sources list */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="bg-bg-tertiary border border-t-0 border-border px-3 sm:px-4 py-3">
              <ol className="space-y-1.5">
                {searchData.results.map((result, idx) => {
                  const numbers = searchData.result_numbers;
                  const sourceNumber = numbers && numbers.length === searchData.results.length
                    ? numbers[idx]
                    : (searchData.source_start_index ?? 1) + idx;
                  return (
                  <li key={idx} className="flex items-baseline gap-2 text-[length:var(--text-sm)]">
                    <span className="text-[var(--accent-emerald)] font-medium shrink-0">
                      {sourceNumber}.
                    </span>
                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-baseline gap-1.5 min-w-0 hover:underline"
                      title={result.url}
                    >
                      <span className="text-[var(--accent-emerald)] break-all">
                        {result.title}
                      </span>
                      <span className="text-text-muted text-[length:var(--text-xs)] shrink-0">
                        {extractDomain(result.url)}
                      </span>
                      <IconExternalLink className="w-2.5 h-2.5 text-text-muted shrink-0 opacity-0 group-hover:opacity-100 transition-opacity self-center" />
                    </a>
                  </li>
                  );
                })}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
