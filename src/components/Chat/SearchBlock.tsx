import { useState, memo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SearchData, SearchResult, SearchQuery } from "../../types";
import { IconExternalLink } from "../Icons";
import { Markdown } from "../Markdown";

interface SearchBlockProps {
  searchData: SearchData;
}

interface SearchResultItemProps {
  result: SearchResult;
  index: number;
}

// Extract domain from URL
function extractDomain(url: string): string {
  try {
    const hostname = new URL(url).hostname;
    return hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// Format temporal filter for display
function formatTemporalFilter(query: SearchQuery): string | null {
  if (query.recency) {
    const labels: Record<string, string> = {
      day: "past 24h",
      week: "past week",
      month: "past month",
      year: "past year",
    };
    return labels[query.recency] || query.recency;
  }
  if (query.date_after || query.date_before) {
    if (query.date_after && query.date_before) {
      return `${query.date_after} - ${query.date_before}`;
    }
    if (query.date_after) {
      return `after ${query.date_after}`;
    }
    if (query.date_before) {
      return `before ${query.date_before}`;
    }
  }
  return null;
}

// Individual search result with collapsible content
const SearchResultItem = memo(function SearchResultItem({ result, index }: SearchResultItemProps) {
  const [isContentExpanded, setIsContentExpanded] = useState(false);

  return (
    <div className="p-3 bg-bg-secondary border border-border">
      <div className="flex items-start gap-2">
        <span className="text-[var(--accent-emerald)] font-medium shrink-0">
          [{index + 1}]
        </span>
        <div className="min-w-0 flex-1">
          {/* Title link */}
          <a
            href={result.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 hover:underline"
          >
            <span className="text-[var(--accent-emerald)] truncate">
              {result.title}
            </span>
            <IconExternalLink className="w-3 h-3 text-text-muted shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </a>
          {/* Domain and date */}
          <div className="text-[length:var(--text-xs)] text-text-muted mt-0.5">
            {extractDomain(result.url)}
            {result.date && <span className="ml-2">{result.date}</span>}
          </div>
          {/* Collapsible content */}
          <div className="mt-2">
            <button
              onClick={() => setIsContentExpanded(!isContentExpanded)}
              className="flex items-center gap-1 text-[length:var(--text-xs)] text-text-muted hover:text-text-secondary transition-colors"
            >
              <motion.svg
                animate={{ rotate: isContentExpanded ? 90 : 0 }}
                transition={{ duration: 0.15 }}
                className="w-3 h-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="9 18 15 12 9 6" />
              </motion.svg>
              <span>{isContentExpanded ? "Hide content" : "Show content"}</span>
            </button>
            <AnimatePresence initial={false}>
              {isContentExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.15, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <div className="text-text-secondary mt-2 search-result-content">
                    <Markdown content={result.snippet} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
});

export const SearchBlock = memo(function SearchBlock({ searchData }: SearchBlockProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const queryCount = searchData.queries.length;
  const sourceCount = searchData.results.length;

  return (
    <div className="search-block mb-4">
      {/* Toggle Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          group flex items-center gap-2 w-full
          px-3 py-2
          bg-[var(--accent-emerald-dim)]
          border border-[var(--accent-emerald-border)]
          transition-all duration-200
          hover:border-[var(--accent-emerald)]
          ${isExpanded ? "border-b-0" : ""}
        `}
      >
        {/* Search summary */}
        <div className="flex items-center gap-2 min-w-0">
          <svg
            className="w-3.5 h-3.5 text-[var(--accent-emerald)]"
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
          <span className="text-[length:var(--text-xs)] uppercase tracking-widest text-[var(--accent-emerald)] glow-emerald">
            Searched
          </span>
          {searchData.mode === 'super' && (
            <span className="px-1.5 py-0.5 text-[length:var(--text-xs)] uppercase tracking-widest bg-[var(--accent-emerald-solid)] text-[var(--bg-primary)] font-semibold">
              Super
            </span>
          )}
          {queryCount > 0 && (
            <span className="text-[length:var(--text-xs)] uppercase tracking-widest text-text-muted">
              {queryCount} {queryCount === 1 ? "query" : "queries"}
            </span>
          )}
          <span className="text-[length:var(--text-xs)] uppercase tracking-widest text-text-muted">
            {sourceCount} {sourceCount === 1 ? "source" : "sources"}
          </span>
        </div>

        {/* Chevron */}
        <motion.svg
          animate={{ rotate: isExpanded ? 180 : 0 }}
          transition={{ duration: 0.2 }}
          className="w-4 h-4 text-[var(--accent-emerald)] ml-auto shrink-0"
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
              className={`
                search-content
                bg-[var(--accent-emerald-dim)]
                border border-t-0 border-[var(--accent-emerald-border)]
                px-4 py-3
                max-h-[400px] overflow-y-auto
                text-[length:var(--text-sm)] leading-relaxed
              `}
            >
              {/* Queries Section — hidden on rehydration messages from compaction
                  where queries aren't carried forward. */}
              {queryCount > 0 && (
              <div className="mb-4">
                <div className="text-[length:var(--text-xs)] uppercase tracking-widest text-text-muted mb-2">
                  Queries
                </div>
                <ul className="space-y-1.5">
                  {searchData.queries.map((query, idx) => {
                    const temporalFilter = formatTemporalFilter(query);
                    return (
                      <li
                        key={idx}
                        className="text-text-secondary before:content-['>'] before:text-[var(--accent-emerald)] before:mr-2"
                      >
                        <span>{query.q}</span>
                        {temporalFilter && (
                          <span className="ml-2 px-1.5 py-0.5 text-[length:var(--text-xs)] bg-[var(--accent-emerald-dim)] text-[var(--accent-emerald)] border border-[var(--accent-emerald-border)] rounded">
                            {temporalFilter}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
              )}

              {/* Sources Section */}
              <div>
                <div className="text-[length:var(--text-xs)] uppercase tracking-widest text-text-muted mb-2">
                  Sources
                </div>
                <div className="space-y-2">
                  {searchData.results.map((result, idx) => (
                    <SearchResultItem key={idx} result={result} index={idx} />
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
