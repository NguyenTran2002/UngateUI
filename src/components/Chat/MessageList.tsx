import { useRef, useEffect, useState, useCallback, useMemo, forwardRef, useImperativeHandle } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Message as MessageType, MediaErrorState, SearchResult } from "../../types";
import { Message } from "./Message";
import { TurnBoundaryZone } from "./TurnBoundaryZone";
import { IconChevronsDown, IconPhoto, IconPaperclip } from "../Icons";
import { isFileType } from "../../utils/imageResize";
import { useApp } from "../../contexts/AppContext";
import {
  getEligibleBoundaryPositions,
  getMessageZone,
  getSummarizedMessageCount,
  computeNextBoundaryState,
} from "../../utils/turnComputation";

interface MessageListProps {
  messages: MessageType[];
  streamingContent: string;
  streamingReasoning: string;
  isStreaming: boolean;
  isReasoning: boolean;
  isSearching: boolean;
  searchStatus: 'generating_queries' | 'fetching_results' | null;
  searchQueryCount: number | null;
  streamingConversationId: string | null;
  currentConversationId: string | null;
  supportsVision: boolean;
  supportsVideo: boolean;
  supportsFileUpload: boolean;
  onMediaError: (error: MediaErrorState) => void;
  modelShortName: string;
}

export interface MessageListHandle {
  scrollToMessage: (index: number) => void;
}

export const MessageList = forwardRef<MessageListHandle, MessageListProps>(function MessageList({
  messages,
  streamingContent,
  streamingReasoning,
  isStreaming,
  isReasoning,
  isSearching,
  searchStatus,
  searchQueryCount,
  streamingConversationId,
  currentConversationId,
  supportsVision,
  supportsVideo,
  supportsFileUpload,
  onMediaError,
  modelShortName,
}, ref) {
  const containerRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    scrollToMessage(index: number) {
      const el = containerRef.current?.querySelector(
        `[data-message-index="${index}"]`
      );
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
  }));
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const dragCounterRef = useRef(0);
  const scrollRafRef = useRef<number>(0);
  const autoScrollRafRef = useRef<number>(0);

  // Check if user is near the bottom of the scroll container
  const checkIfNearBottom = useCallback(() => {
    const el = containerRef.current;
    if (!el) return true;
    const threshold = 50;
    return el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
  }, []);

  // Handle scroll events — throttled to one update per animation frame
  const handleScroll = useCallback(() => {
    if (scrollRafRef.current) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      setIsNearBottom(checkIfNearBottom());
      scrollRafRef.current = 0;
    });
  }, [checkIfNearBottom]);

  // Attach scroll listener
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", handleScroll);
      if (scrollRafRef.current) {
        cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = 0;
      }
    };
  }, [handleScroll]);

  // Auto-scroll to bottom — coalesced to one scroll per animation frame
  useEffect(() => {
    if (containerRef.current && isNearBottom) {
      if (autoScrollRafRef.current) cancelAnimationFrame(autoScrollRafRef.current);
      autoScrollRafRef.current = requestAnimationFrame(() => {
        if (containerRef.current) {
          containerRef.current.scrollTop = containerRef.current.scrollHeight;
        }
        autoScrollRafRef.current = 0;
      });
    }
  }, [messages, streamingContent, streamingReasoning, isNearBottom]);

  // Cleanup auto-scroll RAF on unmount
  useEffect(() => {
    return () => {
      if (autoScrollRafRef.current) {
        cancelAnimationFrame(autoScrollRafRef.current);
        autoScrollRafRef.current = 0;
      }
    };
  }, []);

  // Manual scroll to bottom (also re-enables auto-scroll)
  const scrollToBottom = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: "smooth",
      });
      // Re-enable auto-scroll so it resumes tracking during streaming
      setIsNearBottom(true);
    }
  }, []);

  // Drag-and-drop handlers
  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current++;
    if ((supportsVision || supportsVideo || supportsFileUpload) && e.dataTransfer.types.includes("Files")) {
      setIsDraggingOver(true);
    }
  }, [supportsVision, supportsVideo, supportsFileUpload]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current--;
    if (dragCounterRef.current === 0) {
      setIsDraggingOver(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDraggingOver(false);

    const acceptableFiles = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/") || f.type.startsWith("video/") || (supportsFileUpload && isFileType(f))
    );
    if (acceptableFiles.length === 0) return;

    if (!supportsVision && !supportsVideo && !supportsFileUpload) {
      onMediaError({
        title: "Model Doesn't Support Media",
        errors: [{
          message: `${modelShortName} does not accept image, video, or file inputs.`,
          suggestion: "Switch to a vision-capable model (Gemma 3, Kimi K2.5, or Gemini 3.1 Pro) to use media attachments.",
        }],
      });
      return;
    }

    window.dispatchEvent(new CustomEvent("imageFilesDropped", { detail: acceptableFiles }));
  }, [supportsVision, supportsVideo, supportsFileUpload, onMediaError, modelShortName]);

  // Determine which message is "last" for action button visibility
  const lastUserIndex = messages.reduce(
    (acc, msg, idx) => (msg.role === "user" ? idx : acc),
    -1
  );
  const lastAssistantIndex = messages.reduce(
    (acc, msg, idx) => (msg.role === "assistant" ? idx : acc),
    -1
  );

  // Only show streaming UI if viewing the conversation that's streaming
  const isStreamingCurrentConversation = isStreaming &&
    streamingConversationId === currentConversationId;

  // Build cumulative search results map across all messages for cross-search citation rendering.
  // Rehydration messages from compaction may carry sparse `result_numbers`; prefer those when present.
  const searchResultsMap = useMemo(() => {
    const map = new Map<number, SearchResult>();
    for (const msg of messages) {
      if (msg.search?.results) {
        const numbers = msg.search.result_numbers;
        if (numbers && numbers.length === msg.search.results.length) {
          msg.search.results.forEach((r, i) => {
            map.set(numbers[i], r);
          });
        } else {
          const start = msg.search.source_start_index ?? 1;
          msg.search.results.forEach((r, i) => {
            map.set(start + i, r);
          });
        }
      }
    }
    return map;
  }, [messages]);

  // === Boundary selection mode ===
  const { isBoundarySelectionMode, boundarySelection, setBoundarySelection } = useApp();

  // Eligible boundary positions per-message: positions 1..messageCount-1.
  // Position N means "between message N-1 and message N".
  const eligiblePositions = useMemo(() => {
    if (!isBoundarySelectionMode) return null;
    return getEligibleBoundaryPositions(messages.length, boundarySelection);
  }, [isBoundarySelectionMode, messages.length, boundarySelection]);

  const handleBoundaryClick = useCallback((position: number, type: "head" | "tail") => {
    const next = computeNextBoundaryState(boundarySelection, position, type);
    const summarized = getSummarizedMessageCount(messages.length, next);
    // Allow the click if it leaves at least 1 message in the middle, or clears all boundaries
    if (summarized >= 1 || (next.tailBoundary === null && next.headBoundary === null)) {
      setBoundarySelection(next);
    }
  }, [messages.length, boundarySelection, setBoundarySelection]);

  return (
    <div
      className="relative flex-1 overflow-hidden"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Drop zone overlay */}
      {isDraggingOver && (supportsVision || supportsVideo || supportsFileUpload) && (
        <div className={`absolute inset-0 z-10 flex items-center justify-center bg-bg-primary/80 border-2 border-dashed ${supportsFileUpload ? "border-[var(--accent-sky)]" : "border-[var(--accent-violet)]"} pointer-events-none`}>
          <div className={`flex flex-col items-center gap-3 ${supportsFileUpload ? "text-[var(--accent-sky)]" : "text-[var(--accent-violet)]"}`}>
            {supportsFileUpload ? <IconPaperclip className="w-10 h-10" /> : <IconPhoto className="w-10 h-10" />}
            <span className="text-sm font-medium uppercase tracking-wider">
              {supportsFileUpload ? "Drop files to attach" : supportsVideo ? "Drop media to attach" : "Drop images to attach"}
            </span>
          </div>
        </div>
      )}
      <div
        ref={containerRef}
        className="h-full overflow-y-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-6 space-y-4 lg:space-y-6"
      >
        {/* Historical messages — no animation wrappers */}
        {messages.map((message, index) => {
          // For assistant messages, get the immediately preceding user message
          const precedingUserMessage = message.role === "assistant" && index > 0
            ? messages[index - 1]
            : undefined;
          // Search cost comes from the preceding user message's search data
          const searchCostUsd = precedingUserMessage?.search?.cost_usd;

          // Boundary selection mode: zone styling
          const zone = isBoundarySelectionMode
            ? getMessageZone(index, boundarySelection, messages.length)
            : null;
          const isSummarized = zone === "summarized";

          // Render a boundary zone after every message except the last.
          // Boundary position = index + 1 (between message[index] and message[index+1]).
          const boundaryPosition = isBoundarySelectionMode && index < messages.length - 1
            ? index + 1
            : null;

          return (
            <div key={`${message.role}-${index}`} data-message-index={index}>
              <div className={isBoundarySelectionMode
                ? `transition-opacity duration-200 ${isSummarized ? "opacity-40" : "opacity-100"}`
                : ""
              }>
                <Message
                  message={message}
                  isLastUser={index === lastUserIndex}
                  isLastAssistant={index === lastAssistantIndex}
                  isStreaming={false}
                  precedingUserMessage={precedingUserMessage}
                  searchCostUsd={searchCostUsd}
                  searchResultsMap={searchResultsMap}
                  interactionDisabled={isBoundarySelectionMode}
                />
              </div>
              {boundaryPosition !== null && (
                <TurnBoundaryZone
                  position={boundaryPosition}
                  isHeadEligible={eligiblePositions?.head.has(boundaryPosition) ?? false}
                  isTailEligible={eligiblePositions?.tail.has(boundaryPosition) ?? false}
                  isHeadActive={boundarySelection.headBoundary === boundaryPosition}
                  isTailActive={boundarySelection.tailBoundary === boundaryPosition}
                  onClick={handleBoundaryClick}
                />
              )}
            </div>
          );
        })}

        {/* Search progress indicator — animated entrance */}
        <AnimatePresence>
          {isStreamingCurrentConversation && isSearching && !streamingContent && !streamingReasoning && (
            <motion.div
              key="searching"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="max-w-4xl"
            >
              {/* Search progress indicator styled like assistant message */}
              <div className="flex items-center gap-2 mb-2 text-[length:var(--text-xs)] uppercase tracking-widest">
                <span className="text-[var(--accent-emerald)]">Searching</span>
              </div>
              <div className="p-4 text-[length:var(--text-base)] leading-relaxed border bg-bg-secondary border-border border-l-[3px] border-l-[var(--accent-emerald)]">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-emerald)] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-emerald)]"></span>
                  </span>
                  <span className="text-[var(--accent-emerald)] searching-pulse searching-dots">
                    {searchStatus === 'generating_queries'
                      ? 'Searching'
                      : `Searching ${searchQueryCount ?? ''} ${searchQueryCount === 1 ? 'source' : 'sources'}`}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Streaming message — animated entrance */}
        <AnimatePresence>
          {isStreamingCurrentConversation && !isSearching && (() => {
            const lastMessage = messages.length > 0 ? messages[messages.length - 1] : undefined;
            return (
              <motion.div
                key="streaming"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <Message
                  message={{
                    role: "assistant",
                    content: streamingContent,
                  }}
                  isLastUser={false}
                  isLastAssistant={false}
                  isStreaming={true}
                  streamingReasoning={streamingReasoning}
                  isReasoning={isReasoning}
                  precedingUserMessage={lastMessage}
                  searchResultsMap={searchResultsMap}
                />
              </motion.div>
            );
          })()}
        </AnimatePresence>
      </div>

      {/* Scroll to bottom button */}
      <AnimatePresence>
        {!isNearBottom && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            onClick={scrollToBottom}
            className="absolute bottom-3 right-3 sm:bottom-4 sm:right-4 lg:bottom-6 lg:right-6 w-10 h-10 flex items-center justify-center
                       bg-bg-secondary border border-accent-cyan text-accent-cyan
                       hover:bg-accent-cyan-dim hover:shadow-[0_0_20px_var(--accent-cyan-glow)]
                       transition-all duration-150 cursor-pointer"
            aria-label="Scroll to bottom"
          >
            <IconChevronsDown className="w-5 h-5" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
});
