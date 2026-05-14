import { memo } from "react";
import { IconCopy, IconEdit, IconRefresh, IconTrash, IconCheck, IconGlobeRefresh, IconBookmark, IconBookmarkFilled } from "../Icons";

interface MessageActionsProps {
  isUser: boolean;
  isLastUser: boolean;
  isLastAssistant: boolean;
  copied: boolean;
  bookmarked: boolean;
  hasSearchData?: boolean;
  onCopy: () => void;
  onEdit: () => void;
  onRegenerate: () => void;
  onResearch?: () => void;
  onDelete: () => void;
  onToggleBookmark: () => void;
}

export const MessageActions = memo(function MessageActions({
  isUser,
  isLastAssistant,
  copied,
  bookmarked,
  hasSearchData,
  onCopy,
  onEdit,
  onRegenerate,
  onResearch,
  onDelete,
  onToggleBookmark,
}: MessageActionsProps) {
  return (
    <div
      className={`flex items-start mt-2 ${isUser ? "flex-row-reverse" : "flex-row"} justify-between`}
    >
      {/* Main action buttons */}
      <div className="flex flex-wrap gap-1">
        {/* Copy - always available */}
        <button
          onClick={onCopy}
          className="flex items-center gap-1.5 px-2 py-1 text-[length:var(--text-xs)] text-text-muted hover:text-text-primary transition-colors"
          title="Copy"
        >
          {copied ? (
            <>
              <IconCheck className="w-3 h-3 text-status-success" />
              <span className="text-status-success">Copied</span>
            </>
          ) : (
            <>
              <IconCopy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>

        {/* Edit - for any user message OR any assistant message */}
        {(
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 px-2 py-1 text-[length:var(--text-xs)] text-text-muted hover:text-text-primary transition-colors"
            title="Edit"
          >
            <IconEdit className="w-3 h-3" />
            <span>Edit</span>
          </button>
        )}

        {/* Regenerate - only for last assistant message */}
        {!isUser && isLastAssistant && (
          <button
            onClick={onRegenerate}
            className="flex items-center gap-1.5 px-2 py-1 text-[length:var(--text-xs)] text-text-muted hover:text-text-primary transition-colors"
            title="Regenerate"
          >
            <IconRefresh className="w-3 h-3" />
            <span>Regenerate</span>
          </button>
        )}

        {/* Re-search - only for last assistant message when search data exists */}
        {!isUser && isLastAssistant && hasSearchData && onResearch && (
          <button
            onClick={onResearch}
            className="flex items-center gap-1.5 px-2 py-1 text-[length:var(--text-xs)] text-text-muted hover:text-accent-emerald transition-colors"
            title="Re-search"
          >
            <IconGlobeRefresh className="w-3 h-3" />
            <span>Re-search</span>
          </button>
        )}

        {/* Delete - available on all messages */}
        <button
          onClick={onDelete}
          className="flex items-center gap-1.5 px-2 py-1 text-[length:var(--text-xs)] text-text-muted hover:text-status-error transition-colors"
          title="Delete"
        >
          <IconTrash className="w-3 h-3" />
          <span>Delete</span>
        </button>
      </div>

      {/* Bookmark - opposite side */}
      <button
        onClick={onToggleBookmark}
        className={`flex items-center gap-1.5 px-2 py-1 text-[length:var(--text-xs)] transition-colors ${
          bookmarked
            ? "text-accent-amber"
            : "text-text-muted hover:text-text-primary"
        }`}
        title={bookmarked ? "Remove bookmark" : "Bookmark"}
      >
        {bookmarked ? (
          <IconBookmarkFilled className="w-3 h-3" />
        ) : (
          <IconBookmark className="w-3 h-3" />
        )}
        <span>{bookmarked ? "Bookmarked" : "Bookmark"}</span>
      </button>
    </div>
  );
});
