import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ConversationSummary, Folder } from "../../types";
import { ConversationItem } from "./ConversationItem";
import { IconChevronRight, IconFolder, IconEdit, IconTrash, IconEye, IconEyeOff, IconStar, IconStarFilled } from "../Icons";

interface FolderItemProps {
  folder: Folder;
  conversations: ConversationSummary[];
  selectedConversationId?: string;
  streamingConversationId?: string | null;
  onSelectConversation: (id: string) => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: () => void;
  onToggleFolderHidden: (isHidden: boolean) => void;
  onToggleFolderStarred: (isStarred: boolean) => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string, title: string) => void;
  onDuplicateConversation: (id: string) => void;
  onToggleConversationHidden: (id: string, isHidden: boolean) => void;
  onToggleConversationStarred: (id: string, isStarred: boolean) => void;
  onMoveConversation: (conversationId: string, folderId: string | null) => void;
  isMobile?: boolean;
}

export function FolderItem({
  folder,
  conversations,
  selectedConversationId,
  streamingConversationId,
  onSelectConversation,
  onRenameFolder,
  onDeleteFolder,
  onToggleFolderHidden,
  onToggleFolderStarred,
  onRenameConversation,
  onDeleteConversation,
  onDuplicateConversation,
  onToggleConversationHidden,
  onToggleConversationStarred,
  onMoveConversation,
  isMobile = false,
}: FolderItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameName, setRenameName] = useState(folder.name);
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleToggle = useCallback(() => {
    if (!isRenaming) {
      setIsExpanded((prev) => !prev);
    }
  }, [isRenaming]);

  const handleStartRename = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      setIsRenaming(true);
      setRenameName(folder.name);
      setTimeout(() => inputRef.current?.select(), 0);
    },
    [folder.name]
  );

  const handleSaveRename = useCallback(() => {
    if (renameName.trim() && renameName !== folder.name) {
      onRenameFolder(folder.id, renameName.trim());
    }
    setIsRenaming(false);
  }, [renameName, folder, onRenameFolder]);

  const handleCancelRename = useCallback(() => {
    setIsRenaming(false);
    setRenameName(folder.name);
  }, [folder.name]);

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onDeleteFolder();
    },
    [onDeleteFolder]
  );

  const handleToggleHidden = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleFolderHidden(!folder.is_hidden);
    },
    [folder.is_hidden, onToggleFolderHidden]
  );

  const handleToggleStarred = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleFolderStarred(!folder.is_starred);
    },
    [folder.is_starred, onToggleFolderStarred]
  );

  // Drag and drop handlers
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const conversationId = e.dataTransfer.getData("conversationId");
      if (conversationId) {
        onMoveConversation(conversationId, folder.id);
        setIsExpanded(true);
      }
    },
    [folder.id, onMoveConversation]
  );

  return (
    <motion.div
      layout
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
      transition={{ duration: 0.2 }}
      className="mb-1"
    >
      {/* Folder header */}
      <div
        onClick={handleToggle}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          group flex items-center gap-2 px-3 py-2 mx-1 rounded cursor-pointer transition-colors border
          ${isDragOver ? "bg-accent-cyan-dim border-accent-cyan" : "hover:bg-bg-hover border-transparent"}
        `}
      >
        <motion.div
          animate={{ rotate: isExpanded ? 90 : 0 }}
          transition={{ duration: 0.15 }}
        >
          <IconChevronRight className="w-3 h-3 text-text-muted" />
        </motion.div>

        <IconFolder className="w-4 h-4 text-accent-amber" />

        {isRenaming ? (
          <input
            ref={inputRef}
            type="text"
            value={renameName}
            onChange={(e) => setRenameName(e.target.value)}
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
          <span className="flex-1 text-xs font-medium text-text-secondary truncate">
            {folder.name}
          </span>
        )}

        {/* Actions - always in layout, invisible until hover (except starred/hidden indicators) */}
        {!isRenaming && (
          <div className={`flex items-center gap-1 transition-opacity ${folder.is_starred || folder.is_hidden ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-active:opacity-100"}`}>
            {/* Edit button */}
            <button
              onClick={handleStartRename}
              className={`p-1 rounded hover:bg-bg-tertiary text-text-muted hover:text-text-primary transition-colors ${folder.is_starred || folder.is_hidden ? "opacity-0 group-hover:opacity-100" : ""}`}
            >
              <IconEdit className="w-3 h-3" />
            </button>
            {/* Delete button */}
            <button
              onClick={handleDelete}
              className={`p-1 rounded hover:bg-status-error-dim text-text-muted hover:text-status-error transition-colors ${folder.is_starred || folder.is_hidden ? "opacity-0 group-hover:opacity-100" : ""}`}
            >
              <IconTrash className="w-3 h-3" />
            </button>
            {/* Eye icon - always show eye-off if hidden, show eye on hover if visible */}
            <button
              onClick={handleToggleHidden}
              className={`p-1 rounded hover:bg-bg-tertiary text-text-muted hover:text-text-primary transition-colors ${folder.is_hidden ? "opacity-100" : folder.is_starred ? "opacity-0 group-hover:opacity-100" : ""}`}
              title={folder.is_hidden ? "Unhide folder and contents" : "Hide folder and contents"}
            >
              {folder.is_hidden ? (
                <IconEyeOff className="w-3 h-3" />
              ) : (
                <IconEye className="w-3 h-3" />
              )}
            </button>
            {/* Star button - always show filled star if starred */}
            <button
              onClick={handleToggleStarred}
              className={`p-1 rounded hover:bg-bg-tertiary transition-colors ${folder.is_starred ? "text-accent-amber" : "text-text-muted hover:text-accent-amber"} ${folder.is_starred ? "opacity-100" : folder.is_hidden ? "opacity-0 group-hover:opacity-100" : ""}`}
              title={folder.is_starred ? "Unstar" : "Star"}
            >
              {folder.is_starred ? (
                <IconStarFilled className="w-3 h-3" />
              ) : (
                <IconStar className="w-3 h-3" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Folder contents */}
      <AnimatePresence>
        {isExpanded && conversations.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="overflow-hidden pl-4"
          >
            <AnimatePresence mode="popLayout">
              {conversations.map((conv) => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isSelected={selectedConversationId === conv.id}
                  onSelect={() => onSelectConversation(conv.id)}
                  onRename={(title) => onRenameConversation(conv.id, title)}
                  onDelete={() => onDeleteConversation(conv.id, conv.title)}
                  onDuplicate={() => onDuplicateConversation(conv.id)}
                  onToggleHidden={(isHidden) => onToggleConversationHidden(conv.id, isHidden)}
                  onToggleStarred={(isStarred) => onToggleConversationStarred(conv.id, isStarred)}
                  isIndented
                  isGenerating={conv.id === streamingConversationId}
                  isMobile={isMobile}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
