import { useMemo, useCallback, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { useApp } from "../../contexts/AppContext";
import { Header } from "./Header";
import { MessageList, MessageListHandle } from "./MessageList";
import { InputArea } from "./InputArea";
import { EmptyState } from "./EmptyState";
import { ConversationBuilder } from "./ConversationBuilder";
import { BoundarySelectionBar } from "./BoundarySelectionBar";
import { BookmarkListModal } from "../Modal/BookmarkListModal";
import { SearchResult } from "../../types";
import {
  boundariesToCounts,
  getSummarizedMessageCount,
} from "../../utils/turnComputation";

export function ChatArea() {
  const {
    messages,
    isNewConversation,
    streamingContent,
    streamingReasoning,
    isStreaming,
    isReasoning,
    isSearching,
    searchStatus,
    searchQueryCount,
    streamingConversationId,
    currentConversation,
    settings,
    getModelInfo,
    isBuilderMode,
    setIsBuilderMode,
    setMediaError,
    isBoundarySelectionMode,
    boundarySelection,
    exitBoundarySelection,
    bookmarkModalOpen,
    setBookmarkModalOpen,
    toggleBookmark,
  } = useApp();

  const currentModelInfo = getModelInfo(settings.model_id);
  const messageListRef = useRef<MessageListHandle>(null);

  const showEmptyState = isNewConversation && messages.length === 0;

  // Compute message counts for the BoundarySelectionBar
  const selectionSummary = useMemo(() => {
    if (!isBoundarySelectionMode) return null;
    const { headMessageCount, tailMessageCount } = boundariesToCounts(messages.length, boundarySelection);
    const summarized = getSummarizedMessageCount(messages.length, boundarySelection);
    return {
      headMessages: headMessageCount,
      summarizedMessages: summarized,
      tailMessages: tailMessageCount,
      totalMessages: messages.length,
    };
  }, [isBoundarySelectionMode, messages, boundarySelection]);

  const handleSelectionConfirm = useCallback(() => {
    exitBoundarySelection(false); // keep boundaries so InputArea can read them
  }, [exitBoundarySelection]);

  const handleSelectionCancel = useCallback(() => {
    exitBoundarySelection(true); // clear boundaries
  }, [exitBoundarySelection]);

  // Bookmarks
  const bookmarks = useMemo(
    () => messages.map((m, i) => ({ message: m, index: i })).filter(({ message }) => message.bookmarked),
    [messages]
  );

  // Build search results map for bookmark modal (same logic as MessageList).
  // Honor rehydration messages' sparse `result_numbers` when present.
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

  const handleScrollToMessage = useCallback((index: number) => {
    setBookmarkModalOpen(false);
    setTimeout(() => messageListRef.current?.scrollToMessage(index), 200);
  }, [setBookmarkModalOpen]);

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-bg-primary">
      <Header />

      <div className="flex-1 overflow-hidden flex flex-col">
        {isBuilderMode ? (
          <ConversationBuilder />
        ) : showEmptyState ? (
          <EmptyState />
        ) : (
          <MessageList
            ref={messageListRef}
            messages={messages}
            streamingContent={streamingContent}
            streamingReasoning={streamingReasoning}
            isStreaming={isStreaming}
            isReasoning={isReasoning}
            isSearching={isSearching}
            searchStatus={searchStatus}
            searchQueryCount={searchQueryCount}
            streamingConversationId={streamingConversationId}
            currentConversationId={currentConversation?.id || null}
            supportsVision={currentModelInfo.supports_vision}
            supportsVideo={currentModelInfo.supports_video}
            supportsFileUpload={currentModelInfo.supports_file_upload}
            onMediaError={setMediaError}
            modelShortName={currentModelInfo.short_name}
          />
        )}
      </div>

      {showEmptyState && !isBuilderMode && (
        <div className="px-4 pb-2 flex justify-center">
          <button
            onClick={() => setIsBuilderMode(true)}
            className="text-xs text-text-muted hover:text-text-secondary transition-colors"
          >
            or Build Conversation from scratch
          </button>
        </div>
      )}

      {/* Boundary selection bar replaces InputArea during selection mode */}
      <AnimatePresence>
        {isBoundarySelectionMode && selectionSummary && (
          <BoundarySelectionBar
            headMessages={selectionSummary.headMessages}
            summarizedMessages={selectionSummary.summarizedMessages}
            tailMessages={selectionSummary.tailMessages}
            canConfirm={boundarySelection.headBoundary !== null || boundarySelection.tailBoundary !== null}
            onConfirm={handleSelectionConfirm}
            onCancel={handleSelectionCancel}
          />
        )}
      </AnimatePresence>

      {!isBuilderMode && <InputArea />}

      {/* Bookmark list modal */}
      <AnimatePresence>
        {bookmarkModalOpen && (
          <BookmarkListModal
            bookmarks={bookmarks}
            onClose={() => setBookmarkModalOpen(false)}
            onRemoveBookmark={(index) => toggleBookmark(index)}
            onScrollToMessage={handleScrollToMessage}
            modelShortName={currentModelInfo.short_name}
            searchResultsMap={searchResultsMap}
            messages={messages}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
