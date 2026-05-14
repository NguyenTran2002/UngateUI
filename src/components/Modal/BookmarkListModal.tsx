import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Message as MessageType, SearchResult } from "../../types";
import { Message } from "../Chat/Message";
import { IconBookmarkFilled, IconBookmarkOff, IconX, IconArrowLeft } from "../Icons";

interface BookmarkEntry {
  message: MessageType;
  index: number;
}

interface BookmarkListModalProps {
  bookmarks: BookmarkEntry[];
  onClose: () => void;
  onRemoveBookmark: (index: number) => void;
  onScrollToMessage: (index: number) => void;
  modelShortName: string;
  searchResultsMap?: Map<number, SearchResult>;
  messages: MessageType[];
}

const TRUNCATE_HEIGHT = 280;

function TruncatedBookmarkEntry({
  entry,
  onSelect,
  onRemove,
  searchResultsMap,
  messages,
}: {
  entry: BookmarkEntry;
  onSelect: () => void;
  onRemove: () => void;
  searchResultsMap?: Map<number, SearchResult>;
  messages: MessageType[];
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);

  const checkOverflow = useCallback(() => {
    if (contentRef.current) {
      setIsOverflowing(contentRef.current.scrollHeight > TRUNCATE_HEIGHT);
    }
  }, []);

  useEffect(() => {
    checkOverflow();
  }, [checkOverflow]);

  // Find preceding user message for assistant message search data
  const precedingUserMessage = useMemo(() => {
    if (entry.message.role !== "assistant") return undefined;
    const idx = entry.index;
    if (idx > 0 && messages[idx - 1]?.role === "user") {
      return messages[idx - 1];
    }
    return undefined;
  }, [entry, messages]);

  return (
    <div
      className="relative cursor-pointer group hover:bg-bg-hover/50 transition-colors"
      onClick={onSelect}
    >
      {/* Truncated message render */}
      <div className="px-4 sm:px-6 pt-4 pb-2">
        <div
          ref={contentRef}
          className="overflow-hidden [&>div]:max-w-none [&>div]:ml-0"
          style={{ maxHeight: isOverflowing ? TRUNCATE_HEIGHT : undefined }}
        >
          <Message
            message={entry.message}
            isLastUser={false}
            isLastAssistant={false}
            isStreaming={false}
            precedingUserMessage={precedingUserMessage}
            searchResultsMap={searchResultsMap}
            interactionDisabled={true}
            compact={true}
          />
        </div>

        {/* Gradient fade for overflowing content */}
        {isOverflowing && (
          <div
            className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none"
            style={{
              background: "linear-gradient(to bottom, transparent, var(--bg-secondary))",
            }}
          />
        )}
      </div>

      {/* Remove bookmark button — floating top-right corner */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="absolute top-7 right-7 sm:right-9 w-8 h-8 flex items-center justify-center rounded border border-border bg-bg-secondary text-text-muted/50 hover:text-status-error hover:border-status-error transition-colors opacity-0 group-hover:opacity-100 group-active:opacity-100 z-10"
        title="Remove bookmark"
      >
        <IconBookmarkOff className="w-4 h-4" />
      </button>
    </div>
  );
}

export function BookmarkListModal({
  bookmarks,
  onClose,
  onRemoveBookmark,
  onScrollToMessage,
  searchResultsMap,
  messages,
}: BookmarkListModalProps) {
  const [selectedBookmark, setSelectedBookmark] = useState<BookmarkEntry | null>(null);

  // For expanded view, find the preceding user message (needed for search data on assistant messages)
  const precedingUserMessage = useMemo(() => {
    if (!selectedBookmark || selectedBookmark.message.role !== "assistant") return undefined;
    const idx = selectedBookmark.index;
    if (idx > 0 && messages[idx - 1]?.role === "user") {
      return messages[idx - 1];
    }
    return undefined;
  }, [selectedBookmark, messages]);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-50"
        onClick={onClose}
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
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-3rem)] sm:max-w-[75vw] lg:max-w-[75vw] xl:max-w-[75vw] max-h-[85vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-border flex-shrink-0">
            {selectedBookmark ? (
              <button
                onClick={() => setSelectedBookmark(null)}
                className="text-text-muted hover:text-text-primary transition-colors"
                title="Back to list"
              >
                <IconArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <IconBookmarkFilled className="w-4 h-4 text-accent-amber" />
            )}
            <h2 className="font-medium uppercase tracking-wider text-text-primary flex-1" style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "12px" }}>
              {selectedBookmark ? "Bookmark" : "Bookmarks"}
              {!selectedBookmark && (
                <span className="ml-2 font-normal text-text-muted">
                  {bookmarks.length}
                </span>
              )}
            </h2>
            <button
              onClick={onClose}
              className="text-text-muted hover:text-text-primary transition-colors"
              title="Close"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto">
            {selectedBookmark ? (
              /* Expanded view — override Message's max-width and alignment to fill container */
              <div className="p-4 sm:p-6 [&>div]:max-w-none [&>div]:ml-0">
                <Message
                  message={selectedBookmark.message}
                  isLastUser={false}
                  isLastAssistant={false}
                  isStreaming={false}
                  precedingUserMessage={precedingUserMessage}
                  searchResultsMap={searchResultsMap}
                  interactionDisabled={true}
                />
              </div>
            ) : bookmarks.length === 0 ? (
              /* Empty state — all bookmarks removed */
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <IconBookmarkFilled className="w-8 h-8 text-text-muted/20 mb-3" />
                <p className="text-sm text-text-muted">No bookmarks</p>
              </div>
            ) : (
              /* List view — truncated rendered messages */
              <div className="divide-y divide-border">
                {bookmarks.map((entry) => (
                  <TruncatedBookmarkEntry
                    key={entry.index}
                    entry={entry}
                    onSelect={() => setSelectedBookmark(entry)}
                    onRemove={() => onRemoveBookmark(entry.index)}
                    searchResultsMap={searchResultsMap}
                    messages={messages}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer — only in expanded view */}
          {selectedBookmark && (
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-border bg-bg-tertiary flex-shrink-0">
              <button
                onClick={() => onScrollToMessage(selectedBookmark.index)}
                className="btn btn-primary py-2 px-4"
              >
                Move to Message
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
