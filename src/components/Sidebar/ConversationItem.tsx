import { useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { ConversationSummary } from "../../types";
import { useApp } from "../../contexts/AppContext";
import { IconEdit, IconTrash, IconMessage, IconEye, IconEyeOff, IconStar, IconStarFilled, IconCopy } from "../Icons";

interface ConversationItemProps {
  conversation: ConversationSummary;
  isSelected: boolean;
  onSelect: () => void;
  onRename: (title: string) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onToggleHidden: (isHidden: boolean) => void;
  onToggleStarred: (isStarred: boolean) => void;
  isIndented?: boolean;
  isGenerating?: boolean;
  isMobile?: boolean;
}

export function ConversationItem({
  conversation,
  isSelected,
  onSelect,
  onRename,
  onDelete,
  onDuplicate,
  onToggleHidden,
  onToggleStarred,
  isIndented = false,
  isGenerating = false,
  isMobile = false,
}: ConversationItemProps) {
  const { getModelInfo } = useApp();
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameTitle, setRenameTitle] = useState(conversation.title);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = useCallback(() => {
    if (!isRenaming) {
      onSelect();
    }
  }, [isRenaming, onSelect]);

  const handleStartRename = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsRenaming(true);
      setRenameTitle(conversation.title);
      setTimeout(() => inputRef.current?.select(), 0);
    },
    [conversation.title]
  );

  const handleSaveRename = useCallback(() => {
    if (renameTitle.trim() && renameTitle !== conversation.title) {
      onRename(renameTitle.trim());
    }
    setIsRenaming(false);
  }, [renameTitle, conversation.title, onRename]);

  const handleCancelRename = useCallback(() => {
    setIsRenaming(false);
    setRenameTitle(conversation.title);
  }, [conversation.title]);

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onDelete();
    },
    [onDelete]
  );

  const handleToggleHidden = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleHidden(!conversation.is_hidden);
    },
    [conversation.is_hidden, onToggleHidden]
  );

  const handleToggleStarred = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleStarred(!conversation.is_starred);
    },
    [conversation.is_starred, onToggleStarred]
  );

  const handleDuplicate = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onDuplicate();
    },
    [onDuplicate]
  );

  // Format relative time
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    return `${diffDays}d ago`;
  };

  // Get model display name
  const modelDisplayName = getModelInfo(conversation.model).display_name;

  // Drag handlers
  const handleDragStart = useCallback(
    (e: React.DragEvent) => {
      e.dataTransfer.setData("conversationId", conversation.id);
      e.dataTransfer.effectAllowed = "move";
    },
    [conversation.id]
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 }}
      transition={{ duration: 0.2 }}
    >
      <div
        onClick={handleClick}
        draggable={!isRenaming && !isMobile}
        onDragStart={handleDragStart}
        className={`
          group flex flex-col gap-1 px-3 py-2.5 mx-1 rounded cursor-pointer transition-colors
          ${isSelected ? "bg-bg-tertiary border-l-2 border-accent-cyan" : "hover:bg-bg-hover border-l-2 border-transparent"}
          ${isIndented ? "ml-2" : ""}
        `}
      >
      {/* Title row */}
      <div className="flex items-center gap-2">
        {isGenerating ? (
          <span className="relative flex h-2 w-2 flex-shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-cyan opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-cyan"></span>
          </span>
        ) : (
          <IconMessage className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />
        )}

        {isRenaming ? (
          <input
            ref={inputRef}
            type="text"
            value={renameTitle}
            onChange={(e) => setRenameTitle(e.target.value)}
            onBlur={handleSaveRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSaveRename();
              if (e.key === "Escape") handleCancelRename();
            }}
            onClick={(e) => e.stopPropagation()}
            className="flex-1 bg-bg-primary border border-border px-2 py-0.5 text-xs text-text-primary focus:outline-none focus:border-accent-cyan"
            autoFocus
          />
        ) : (
          <span
            className={`flex-1 text-xs truncate ${isSelected ? "text-text-primary" : "text-text-secondary"}`}
          >
            {conversation.title}
          </span>
        )}

        {/* Actions - always in layout, invisible until hover (except starred/hidden indicators) */}
        {!isRenaming && (
          <div className={`flex items-center gap-1 transition-opacity ${conversation.is_starred || conversation.is_hidden ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-active:opacity-100"}`}>
            {/* Duplicate button */}
            <button
              onClick={handleDuplicate}
              className={`p-1 rounded hover:bg-bg-tertiary text-text-muted hover:text-text-primary transition-colors ${conversation.is_starred || conversation.is_hidden ? "opacity-0 group-hover:opacity-100" : ""}`}
              title="Duplicate"
            >
              <IconCopy className="w-3 h-3" />
            </button>
            {/* Edit button */}
            <button
              onClick={handleStartRename}
              className={`p-1 rounded hover:bg-bg-tertiary text-text-muted hover:text-text-primary transition-colors ${conversation.is_starred || conversation.is_hidden ? "opacity-0 group-hover:opacity-100" : ""}`}
            >
              <IconEdit className="w-3 h-3" />
            </button>
            {/* Delete button */}
            <button
              onClick={handleDelete}
              className={`p-1 rounded hover:bg-status-error-dim text-text-muted hover:text-status-error transition-colors ${conversation.is_starred || conversation.is_hidden ? "opacity-0 group-hover:opacity-100" : ""}`}
            >
              <IconTrash className="w-3 h-3" />
            </button>
            {/* Eye icon - always show eye-off if hidden, show eye on hover if visible */}
            <button
              onClick={handleToggleHidden}
              className={`p-1 rounded hover:bg-bg-tertiary text-text-muted hover:text-text-primary transition-colors ${conversation.is_hidden ? "opacity-100" : conversation.is_starred ? "opacity-0 group-hover:opacity-100" : ""}`}
              title={conversation.is_hidden ? "Unhide" : "Hide"}
            >
              {conversation.is_hidden ? (
                <IconEyeOff className="w-3 h-3" />
              ) : (
                <IconEye className="w-3 h-3" />
              )}
            </button>
            {/* Star button - always show filled star if starred */}
            <button
              onClick={handleToggleStarred}
              className={`p-1 rounded hover:bg-bg-tertiary transition-colors ${conversation.is_starred ? "text-accent-amber" : "text-text-muted hover:text-accent-amber"} ${conversation.is_starred ? "opacity-100" : conversation.is_hidden ? "opacity-0 group-hover:opacity-100" : ""}`}
              title={conversation.is_starred ? "Unstar" : "Star"}
            >
              {conversation.is_starred ? (
                <IconStarFilled className="w-3 h-3" />
              ) : (
                <IconStar className="w-3 h-3" />
              )}
            </button>
          </div>
        )}
      </div>

        {/* Meta row */}
        {!isRenaming && (
          <div className="flex items-center gap-2 text-[length:var(--text-xs)] text-text-muted pl-5">
            <span>{formatTime(conversation.updated_at)}</span>
            <span className="text-text-muted/50">·</span>
            <span>{modelDisplayName}</span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
