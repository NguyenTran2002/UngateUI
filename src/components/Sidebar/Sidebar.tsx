import { useState, useCallback, useMemo, useEffect, useRef, useLayoutEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "../../contexts/AppContext";
import { useTheme } from "../../contexts/ThemeContext";
import { useResponsive } from "../../hooks/useResponsive";
import { FolderItem } from "./FolderItem";
import { ConversationItem } from "./ConversationItem";
import { IconPlus, IconFolderPlus, IconPalette, IconChartBar, IconX } from "../Icons";
import { AppearanceModal } from "../Modal/AppearanceModal";

const SCROLL_EDGE_THRESHOLD = 60; // pixels from edge to trigger scroll
const SCROLL_SPEED = 8; // pixels per frame

export function Sidebar() {
  const {
    conversations,
    folders,
    currentConversation,
    isNewConversation,
    selectConversation,
    createConversation,
    createFolder,
    updateConversation,
    updateFolder,
    toggleFolderHidden,
    toggleFolderStarred,
    toggleConversationHidden,
    toggleConversationStarred,
    moveConversationToFolder,
    duplicateConversation,
    loadFoldersAndConversations,
    setDeleteModal,
    streamingConversationId,
    sidebarOpen,
    setSidebarOpen,
  } = useApp();

  const { showHidden, appearanceModalOpen, setAppearanceModalOpen } = useTheme();
  const { isMobile, isDesktop } = useResponsive();

  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isDragOverRoot, setIsDragOverRoot] = useState(false);

  // Refs for auto-scroll during drag
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scrollIntervalRef = useRef<number | null>(null);

  // Re-fetch data when showHidden changes
  useEffect(() => {
    loadFoldersAndConversations(showHidden);
  }, [showHidden, loadFoldersAndConversations]);

  // Auto-open sidebar on desktop, auto-close on mobile/tablet (only on resize transitions)
  const prevIsDesktopRef = useRef(isDesktop);
  useLayoutEffect(() => {
    if (prevIsDesktopRef.current !== isDesktop) {
      setSidebarOpen(isDesktop);
      prevIsDesktopRef.current = isDesktop;
    }
  }, [isDesktop, setSidebarOpen]);

  // Sort function: starred first, then by updated_at
  const sortByStarredThenDate = <T extends { is_starred: boolean; updated_at: string }>(items: T[]): T[] => {
    return [...items].sort((a, b) => {
      // Starred items first
      if (a.is_starred !== b.is_starred) {
        return a.is_starred ? -1 : 1;
      }
      // Then by date (newest first)
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
  };

  // Group conversations by folder, sorted with starred first
  const { folderConversations, unfiledConversations, sortedFolders } = useMemo(() => {
    const folderConvs: Record<string, typeof conversations> = {};
    const unfiled: typeof conversations = [];

    folders.forEach((f) => {
      folderConvs[f.id] = [];
    });

    conversations.forEach((conv) => {
      if (conv.folder_id && folderConvs[conv.folder_id]) {
        folderConvs[conv.folder_id].push(conv);
      } else {
        unfiled.push(conv);
      }
    });

    // Sort conversations within each folder
    Object.keys(folderConvs).forEach((folderId) => {
      folderConvs[folderId] = sortByStarredThenDate(folderConvs[folderId]);
    });

    return {
      folderConversations: folderConvs,
      unfiledConversations: sortByStarredThenDate(unfiled),
      sortedFolders: sortByStarredThenDate(folders),
    };
  }, [conversations, folders]);

  const handleNewConversation = useCallback(() => {
    createConversation();
    if (isMobile) setSidebarOpen(false);
  }, [createConversation, isMobile, setSidebarOpen]);

  const handleSelectConversation = useCallback((id: string) => {
    selectConversation(id);
    if (isMobile) setSidebarOpen(false);
  }, [selectConversation, isMobile, setSidebarOpen]);

  const handleCreateFolder = useCallback(async () => {
    if (newFolderName.trim()) {
      await createFolder(newFolderName.trim());
      setNewFolderName("");
      setCreatingFolder(false);
    }
  }, [newFolderName, createFolder]);

  const handleCancelCreateFolder = useCallback(() => {
    setNewFolderName("");
    setCreatingFolder(false);
  }, []);

  const handleDeleteConversation = useCallback(
    (id: string, title: string) => {
      setDeleteModal({
        type: "conversation",
        id,
        name: title,
      });
    },
    [setDeleteModal]
  );

  const handleDeleteFolder = useCallback(
    (id: string, name: string, conversationCount: number) => {
      setDeleteModal({
        type: "folder",
        id,
        name,
        itemCount: conversationCount,
      });
    },
    [setDeleteModal]
  );

  // Root-level drop zone handlers (for moving conversations out of folders)
  const handleRootDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOverRoot(true);
  }, []);

  const handleRootDragLeave = useCallback((e: React.DragEvent) => {
    // Only trigger if leaving the drop zone entirely (not entering a child)
    const relatedTarget = e.relatedTarget as Node | null;
    const currentTarget = e.currentTarget as Node;
    if (!currentTarget.contains(relatedTarget)) {
      setIsDragOverRoot(false);
    }
  }, []);

  const handleRootDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOverRoot(false);
      const conversationId = e.dataTransfer.getData("conversationId");
      if (conversationId) {
        moveConversationToFolder(conversationId, null);
      }
    },
    [moveConversationToFolder]
  );

  // Auto-scroll during drag
  const stopAutoScroll = useCallback(() => {
    if (scrollIntervalRef.current !== null) {
      cancelAnimationFrame(scrollIntervalRef.current);
      scrollIntervalRef.current = null;
    }
  }, []);

  const handleContainerDragOver = useCallback((e: React.DragEvent) => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const mouseY = e.clientY;
    const topEdge = rect.top + SCROLL_EDGE_THRESHOLD;
    const bottomEdge = rect.bottom - SCROLL_EDGE_THRESHOLD;

    // Clear any existing scroll interval
    stopAutoScroll();

    if (mouseY < topEdge) {
      // Scroll up
      const scroll = () => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop -= SCROLL_SPEED;
          scrollIntervalRef.current = requestAnimationFrame(scroll);
        }
      };
      scrollIntervalRef.current = requestAnimationFrame(scroll);
    } else if (mouseY > bottomEdge) {
      // Scroll down
      const scroll = () => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop += SCROLL_SPEED;
          scrollIntervalRef.current = requestAnimationFrame(scroll);
        }
      };
      scrollIntervalRef.current = requestAnimationFrame(scroll);
    }
  }, [stopAutoScroll]);

  const handleContainerDragLeave = useCallback(() => {
    stopAutoScroll();
  }, [stopAutoScroll]);

  const handleContainerDrop = useCallback(() => {
    stopAutoScroll();
  }, [stopAutoScroll]);

  // Cleanup scroll interval on unmount
  useEffect(() => {
    return () => {
      if (scrollIntervalRef.current !== null) {
        cancelAnimationFrame(scrollIntervalRef.current);
      }
    };
  }, []);

  const isNewConversationDisabled = isNewConversation && !currentConversation;

  // Don't render if not open (non-desktop)
  if (!sidebarOpen && !isDesktop) return null;

  // Determine width class
  const widthClass = isMobile
    ? "w-[85vw] max-w-[360px]"
    : isDesktop
      ? "w-sidebar"
      : "w-sidebar-narrow";

  // Mobile: fixed overlay; Tablet: inline narrower; Desktop: inline full
  const positionClass = isMobile
    ? "fixed inset-y-0 left-0 z-40"
    : "relative";

  // Mobile: position is handled by the motion wrapper, not the aside itself
  const mobilePositionClass = isMobile ? "" : positionClass;

  const sidebarContent = (
    <aside className={`${widthClass} ${mobilePositionClass} flex-shrink-0 bg-bg-secondary border-r border-border flex flex-col h-full`}>
      {/* Header row: Logo + close button on mobile/tablet */}
      <div className="px-4 py-5 flex items-center justify-between">
        <div className="text-sm font-semibold tracking-widest text-accent-cyan flex items-center gap-2">
          <span className="animate-blink">&gt;</span>
          <span>UNGATE_</span>
        </div>
        {!isDesktop && (
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-2 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary"
          >
            <IconX className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Action buttons */}
      <div className="px-4 space-y-2">
        <button
          onClick={handleNewConversation}
          disabled={isNewConversationDisabled}
          className="w-full btn btn-primary flex items-center justify-center gap-2"
        >
          <IconPlus className="w-4 h-4" />
          <span>New Conversation</span>
        </button>

        {!creatingFolder ? (
          <button
            onClick={() => setCreatingFolder(true)}
            className="w-full btn flex items-center justify-center gap-2"
          >
            <IconFolderPlus className="w-4 h-4" />
            <span>Create Folder</span>
          </button>
        ) : (
          <div className="flex gap-2">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleCreateFolder();
                if (e.key === "Escape") handleCancelCreateFolder();
              }}
              placeholder="Folder name..."
              autoFocus
              className="input flex-1 text-xs py-2"
            />
            <button
              onClick={handleCreateFolder}
              className="btn btn-primary px-3 py-2"
            >
              Add
            </button>
          </div>
        )}
      </div>

      {/* Conversation list */}
      <div
        ref={scrollContainerRef}
        onDragOver={handleContainerDragOver}
        onDragLeave={handleContainerDragLeave}
        onDrop={handleContainerDrop}
        className="flex-1 overflow-y-auto mt-6 px-2"
      >
        {/* Folders section */}
        {sortedFolders.length > 0 && (
          <div className="mb-4">
            <AnimatePresence mode="popLayout">
              {sortedFolders.map((folder) => (
                <FolderItem
                  key={folder.id}
                  folder={folder}
                  conversations={folderConversations[folder.id] || []}
                  selectedConversationId={currentConversation?.id}
                  streamingConversationId={streamingConversationId}
                  onSelectConversation={handleSelectConversation}
                  onRenameFolder={updateFolder}
                  onDeleteFolder={() =>
                    handleDeleteFolder(
                      folder.id,
                      folder.name,
                      (folderConversations[folder.id] || []).length
                    )
                  }
                  onToggleFolderHidden={(isHidden) => toggleFolderHidden(folder.id, isHidden, !showHidden)}
                  onToggleFolderStarred={(isStarred) => toggleFolderStarred(folder.id, isStarred)}
                  onRenameConversation={(id, title) =>
                    updateConversation({ id, title } as any)
                  }
                  onDeleteConversation={handleDeleteConversation}
                  onDuplicateConversation={duplicateConversation}
                  onToggleConversationHidden={(id, isHidden) => toggleConversationHidden(id, isHidden, !showHidden)}
                  onToggleConversationStarred={(id, isStarred) => toggleConversationStarred(id, isStarred)}
                  onMoveConversation={moveConversationToFolder}
                  isMobile={isMobile}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Unfiled conversations - also serves as root drop zone */}
        {(unfiledConversations.length > 0 || sortedFolders.length > 0) && (
          <div
            onDragOver={handleRootDragOver}
            onDragLeave={handleRootDragLeave}
            onDrop={handleRootDrop}
            className={`
              min-h-[48px] rounded transition-colors border
              ${isDragOverRoot ? "bg-accent-cyan-dim border-accent-cyan" : "border-transparent"}
            `}
          >
            <div className="label px-3 py-2 text-text-muted">
              Conversations
            </div>
            <AnimatePresence mode="popLayout">
              {unfiledConversations.map((conv) => (
                <ConversationItem
                  key={conv.id}
                  conversation={conv}
                  isSelected={currentConversation?.id === conv.id}
                  onSelect={() => handleSelectConversation(conv.id)}
                  onRename={(title) =>
                    updateConversation({ id: conv.id, title } as any)
                  }
                  onDelete={() => handleDeleteConversation(conv.id, conv.title)}
                  onDuplicate={() => duplicateConversation(conv.id)}
                  onToggleHidden={(isHidden) => toggleConversationHidden(conv.id, isHidden, !showHidden)}
                  onToggleStarred={(isStarred) => toggleConversationStarred(conv.id, isStarred)}
                  isGenerating={conv.id === streamingConversationId}
                  isMobile={isMobile}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Empty state */}
        {conversations.length === 0 && sortedFolders.length === 0 && (
          <div className="text-center text-text-muted text-xs py-8 px-4">
            <p>No conversations yet.</p>
            <p className="mt-1">Start a new conversation to begin.</p>
          </div>
        )}
      </div>

      {/* Bottom buttons */}
      <div className="px-4 py-4 border-t border-border flex gap-2">
        <button
          onClick={() => setAppearanceModalOpen(true)}
          className="flex-1 btn flex items-center justify-center gap-2"
        >
          <IconPalette className="w-4 h-4" />
          <span>Appearance</span>
        </button>
        <button
          onClick={() => window.open('/usage', '_blank')}
          className="flex-1 btn flex items-center justify-center gap-2"
        >
          <IconChartBar className="w-4 h-4" />
          <span>Usage</span>
        </button>
      </div>

      {/* Appearance modal */}
      <AnimatePresence>
        {appearanceModalOpen && <AppearanceModal />}
      </AnimatePresence>
    </aside>
  );

  // Mobile: wrap in motion for slide animation
  if (isMobile) {
    return (
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="fixed inset-y-0 left-0 z-40"
      >
        {sidebarContent}
      </motion.div>
    );
  }

  return sidebarContent;
}
