import { useState, useCallback, useRef, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { useApp } from "../../contexts/AppContext";
import { useResponsive } from "../../hooks/useResponsive";
import { IconSend, IconStop, IconGlobe, IconPhoto, IconX, IconScissors, IconPaperclip, IconFile } from "../Icons";
import { CompactAndForkModal } from "../Modal/CompactAndForkModal";
// DORMANT: Reasoning warning modal — nudge is now always applied server-side for reasoning models
// import { ReasoningWarningModal } from "../Modal/ReasoningWarningModal";
import { ImageAttachment, SearchMode } from "../../types";
import { SuperSearchConfirmModal } from "./SuperSearchConfirmModal";
import { processImageFile, processVideoFile, isFileType, processFile } from "../../utils/imageResize";
import { getImageSrc, formatFileSize } from "../../utils/imageUtils";
import { buildRejection, buildModelUnsupportedError, buildVideoStrippedError, buildFileStrippedError, buildProcessingFailedError } from "../../utils/mediaErrors";
import { boundariesToCounts } from "../../utils/turnComputation";

export function InputArea() {
  const {
    sendMessage,
    stopGeneration,
    isStreaming,
    error,
    clearError,
    pendingMessage,
    pendingAttachments,
    clearPendingMessage,
    currentConversation,
    messages,
    settings,
    getModelInfo,
    compactAndFork,
    // DORMANT: used by reasoning warning delete-and-retry flow
    // deleteConversation,
    // selectConversation,
    // lastCompactionParams,
    pendingCompaction,
    setPendingCompaction,
    // clearLastCompactionParams,
    setMediaError,
    setHasVideoAttachments,
    setHasFileAttachments,
    isBoundarySelectionMode,
    boundarySelection,
    enterBoundarySelection,
  } = useApp();
  const { isMobile } = useResponsive();
  const [input, setInput] = useState("");
  const [searchMode, setSearchMode] = useState<SearchMode>('off');
  const [showSuperSearchModal, setShowSuperSearchModal] = useState(false);
  const [attachedImages, setAttachedImages] = useState<ImageAttachment[]>([]);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [showCompactModal, setShowCompactModal] = useState(false);
  // DORMANT: const [showReasoningWarning, setShowReasoningWarning] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Boundary selection mode: track if we're waiting for selection to complete
  const [selectionPending, setSelectionPending] = useState(false);
  const [selectionInitialTail, setSelectionInitialTail] = useState<number | undefined>(undefined);
  const [selectionInitialHead, setSelectionInitialHead] = useState<number | undefined>(undefined);

  const currentModelInfo = getModelInfo(settings.model_id);
  const supportsVision = currentModelInfo.supports_vision;
  const supportsVideo = currentModelInfo.supports_video;
  const supportsFileUpload = currentModelInfo.supports_file_upload;
  const fileAttachInputRef = useRef<HTMLInputElement>(null);

  // Repopulate input when pendingMessage is set (after stop or query gen error)
  useEffect(() => {
    if ((pendingMessage || pendingAttachments.length > 0) && !isStreaming) {
      setInput(pendingMessage);
      setAttachedImages(pendingAttachments);
      clearPendingMessage();
      // Focus the textarea
      textareaRef.current?.focus();
    }
  }, [pendingMessage, pendingAttachments, isStreaming, clearPendingMessage]);

  // Re-enable search toggle on query generation errors (preserve mode if super was on)
  useEffect(() => {
    if (error && (error.code === "QUERY_GEN_ERROR" || error.code === "QUERY_GEN_INVALID_JSON" || error.code === "QUERY_GEN_EMPTY")) {
      setSearchMode((prev) => (prev === 'super' ? 'super' : 'standard'));
    }
  }, [error]);

  // Auto-focus on conversation change
  useEffect(() => {
    textareaRef.current?.focus();
  }, [currentConversation]);

  // Strip video attachments when switching to a non-video model
  useEffect(() => {
    if (!supportsVideo && attachedImages.some(img => img.type === "video")) {
      setAttachedImages(prev => prev.filter(img => img.type !== "video"));
      setMediaError(buildVideoStrippedError(currentModelInfo.short_name));
    }
  }, [supportsVideo]); // eslint-disable-line react-hooks/exhaustive-deps

  // Strip file attachments when switching to a non-file-upload model
  useEffect(() => {
    if (!supportsFileUpload && attachedImages.some(img => img.type === "file")) {
      setAttachedImages(prev => prev.filter(img => img.type !== "file"));
      setMediaError(buildFileStrippedError(currentModelInfo.short_name));
    }
  }, [supportsFileUpload]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep hasVideoAttachments and hasFileAttachments in sync for ModelSwitchConfirmModal
  useEffect(() => {
    setHasVideoAttachments(attachedImages.some(img => img.type === "video"));
    setHasFileAttachments(attachedImages.some(img => img.type === "file"));
  }, [attachedImages, setHasVideoAttachments, setHasFileAttachments]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      const scrollH = textarea.scrollHeight;
      const minH = parseFloat(getComputedStyle(textarea).minHeight) || 0;
      // Only set explicit height when content actually exceeds the CSS min-height
      // floor; otherwise let min-height (which is shared with the row's buttons)
      // govern so the textarea aligns with them.
      textarea.style.height =
        scrollH > minH ? `${Math.min(scrollH, 150)}px` : "";
    }
  }, [input]);

  // DORMANT: Reasoning warning detection — nudge is now always applied server-side
  // for reasoning models, so this two-step detect-and-retry flow is no longer needed.
  // useEffect(() => {
  //   if (!lastCompactionParams || !currentConversation) return;
  //   if (currentConversation.id !== lastCompactionParams.forkId) return;
  //   const modelInfo = getModelInfo(currentConversation.settings.model_id);
  //   if (!modelInfo.supports_reasoning) { clearLastCompactionParams(); return; }
  //   const REHYDRATION_PREFIX = "This conversation is being continued from an earlier session";
  //   const rehydrationMsg = currentConversation.messages.find(
  //     (m) => m.role === "assistant" && m.content.startsWith(REHYDRATION_PREFIX)
  //   );
  //   if (!rehydrationMsg?.stats) { clearLastCompactionParams(); return; }
  //   const hasReasoning = (rehydrationMsg.stats.reasoning_tokens ?? 0) > 0;
  //   if (!hasReasoning) { setShowReasoningWarning(true); } else { clearLastCompactionParams(); }
  // }, [currentConversation, lastCompactionParams, getModelInfo, clearLastCompactionParams]);

  // DORMANT: Auto-open compact modal for delete-and-retry flow
  // useEffect(() => {
  //   if (!pendingCompaction?.autoStart) return;
  //   if (!currentConversation || currentConversation.id !== pendingCompaction.sourceConversationId) return;
  //   setShowCompactModal(true);
  // }, [pendingCompaction, currentConversation]);

  // Boundary selection: trigger handler
  const handleSelectInConversation = useCallback(() => {
    setShowCompactModal(false);
    enterBoundarySelection();
    setSelectionPending(true);
  }, [enterBoundarySelection]);

  // Boundary selection: when selection mode exits, convert boundaries and reopen modal
  useEffect(() => {
    if (!selectionPending || isBoundarySelectionMode) return;
    // Selection mode just ended
    setSelectionPending(false);

    const { headBoundary, tailBoundary } = boundarySelection;
    if (tailBoundary === null && headBoundary === null) {
      // Cancelled — don't reopen modal
      setSelectionInitialTail(undefined);
      setSelectionInitialHead(undefined);
      return;
    }

    // Convert boundaries to counts
    const { headMessageCount, tailMessageCount } = boundariesToCounts(messages.length, boundarySelection);
    setSelectionInitialTail(tailMessageCount); // pass 0 explicitly so modal doesn't fall back to its default
    setSelectionInitialHead(headMessageCount > 0 ? headMessageCount : undefined);
    setShowCompactModal(true);
  }, [selectionPending, isBoundarySelectionMode, boundarySelection, messages]);

  // DORMANT: Delete-and-retry handler for reasoning warning modal
  // const handleDeleteAndRetry = useCallback(async () => {
  //   if (!lastCompactionParams || !currentConversation) return;
  //   const params = lastCompactionParams;
  //   const forkId = currentConversation.id;
  //   setShowReasoningWarning(false);
  //   clearLastCompactionParams();
  //   try {
  //     await deleteConversation(forkId);
  //     await selectConversation(params.sourceId);
  //     setPendingCompaction({
  //       sourceConversationId: params.sourceId,
  //       tailMessageCount: params.tailMessageCount,
  //       headMessageCount: params.headMessageCount,
  //       instructions: params.instructions,
  //       autoStart: true,
  //       nudgeReasoning: true,
  //     });
  //   } catch (err) {
  //     console.error("Failed to delete and retry compaction:", err);
  //   }
  // }, [lastCompactionParams, currentConversation, deleteConversation, selectConversation, setPendingCompaction, clearLastCompactionParams]);

  // Process media files (images, videos, and general files)
  const processFiles = useCallback(async (files: FileList | File[]) => {
    if (!supportsVision && !supportsVideo && !supportsFileUpload) {
      setMediaError(buildModelUnsupportedError(currentModelInfo.short_name));
      return;
    }
    setIsProcessingImage(true);
    try {
      const fileArray = Array.from(files);
      const newAttachments: ImageAttachment[] = [];
      const rejections: { fileName?: string; message: string; suggestion: string }[] = [];
      for (const file of fileArray) {
        // Check if it's a general file attachment (not image/video)
        if (!file.type.startsWith("image/") && !file.type.startsWith("video/") && isFileType(file)) {
          const rejection = buildRejection(file, supportsVideo, supportsFileUpload);
          if (rejection) {
            rejections.push(rejection);
            continue;
          }
          const processed = await processFile(file);
          newAttachments.push(processed);
          continue;
        }
        const rejection = buildRejection(file, supportsVideo, supportsFileUpload);
        if (rejection) {
          rejections.push(rejection);
          continue;
        }
        if (file.type.startsWith("video/")) {
          const processed = await processVideoFile(file);
          newAttachments.push(processed);
        } else if (file.type.startsWith("image/")) {
          const processed = await processImageFile(file);
          newAttachments.push(processed);
        }
      }
      if (newAttachments.length > 0) {
        setAttachedImages((prev) => [...prev, ...newAttachments]);
      }
      if (rejections.length > 0) {
        setMediaError({ title: "File Not Accepted", errors: rejections });
      }
    } catch (err) {
      console.error("Failed to process media:", err);
      setMediaError(buildProcessingFailedError());
    } finally {
      setIsProcessingImage(false);
    }
  }, [supportsVision, supportsVideo, supportsFileUpload, currentModelInfo.short_name, setMediaError]);

  // Listen for dropped media from MessageList
  useEffect(() => {
    if (!supportsVision && !supportsVideo && !supportsFileUpload) return;
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<File[]>;
      if (customEvent.detail) {
        processFiles(customEvent.detail);
      }
    };
    window.addEventListener("imageFilesDropped", handler);
    return () => window.removeEventListener("imageFilesDropped", handler);
  }, [supportsVision, supportsVideo, supportsFileUpload, processFiles]);

  // Handle paste with media (images, videos, and files)
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const files = e.clipboardData.files;
    if (files.length === 0) return;
    const acceptableFiles = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/") || (supportsFileUpload && isFileType(f))
    );
    if (acceptableFiles.length === 0) return;
    if (!supportsVision && !supportsVideo && !supportsFileUpload) {
      setMediaError(buildModelUnsupportedError(currentModelInfo.short_name));
      return;
    }
    e.preventDefault();
    processFiles(acceptableFiles);
  }, [supportsVision, supportsVideo, supportsFileUpload, processFiles, currentModelInfo.short_name, setMediaError]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
    // Reset the input so the same file can be selected again
    e.target.value = "";
  }, [processFiles]);

  const removeImage = useCallback((index: number) => {
    setAttachedImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = useCallback(() => {
    if ((!input.trim() && attachedImages.length === 0) || isStreaming) return;

    sendMessage(input.trim(), searchMode, attachedImages.length > 0 ? attachedImages : undefined);
    setInput("");
    setAttachedImages([]);
    setSearchMode('off'); // Reset search toggle after sending — per-message lifetime

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [input, isStreaming, sendMessage, searchMode, attachedImages]);

  // Globe button click cycles: off → standard → (modal: yes → super, no → off) → off.
  const handleGlobeClick = useCallback(() => {
    if (searchMode === 'off') {
      setSearchMode('standard');
    } else if (searchMode === 'standard') {
      setShowSuperSearchModal(true);
    } else {
      setSearchMode('off');
    }
  }, [searchMode]);

  const handleStop = useCallback(() => {
    stopGeneration();
  }, [stopGeneration]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
      // Allow Escape to stop generation
      if (e.key === "Escape" && isStreaming) {
        e.preventDefault();
        handleStop();
      }
    },
    [handleSubmit, handleStop, isStreaming]
  );

  const hasContent = input.trim() || attachedImages.length > 0;

  // Hide input area during boundary selection mode (BoundarySelectionBar replaces it)
  // But still render the modals so they can reopen after selection
  if (isBoundarySelectionMode) {
    return null;
  }

  return (
    <>
    <div className="flex-shrink-0 border-t border-border bg-bg-secondary p-3 sm:p-4 lg:p-6">
      {/* Error display */}
      {error && (
        <div className="mb-3 sm:mb-4 p-3 sm:p-4 bg-status-error-dim border border-status-error text-status-error">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <div className="text-xs font-semibold uppercase tracking-wider mb-1">
                &gt; ERROR: {error.code}
              </div>
              <div className="text-sm">{error.message}</div>
            </div>
            <button
              onClick={clearError}
              className="btn btn-danger text-xs py-1 px-3"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Media preview strip */}
      {attachedImages.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {attachedImages.map((img, i) => (
            img.type === "file" ? (
              /* File attachment pill */
              <div key={i} className="relative group flex items-center gap-2 px-3 py-2 border border-[var(--accent-sky-border)] bg-[var(--accent-sky-dim)] text-sm max-w-[240px]">
                <IconFile className="w-4 h-4 text-[var(--accent-sky)] flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-text-primary text-xs">{img.filename || "file"}</div>
                  {img.file_size != null && (
                    <div className="text-text-muted text-[length:var(--text-xs)]">{formatFileSize(img.file_size)}</div>
                  )}
                </div>
                <button
                  onClick={() => removeImage(i)}
                  className="w-4 h-4 flex items-center justify-center text-text-muted
                             hover:text-status-error transition-colors flex-shrink-0"
                  aria-label={`Remove ${img.filename || "file"}`}
                >
                  <IconX className="w-3 h-3" />
                </button>
              </div>
            ) : (
              /* Image/video thumbnail */
              <div key={i} className="relative group w-[80px] h-[80px] flex-shrink-0">
                <img
                  src={getImageSrc(img)}
                  alt={`Attachment ${i + 1}`}
                  className="w-full h-full object-cover border border-[var(--accent-violet-border)]"
                />
                {img.type === "video" && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-8 h-8 rounded-full bg-black/60 flex items-center justify-center">
                      <div className="w-0 h-0 border-t-[6px] border-t-transparent border-b-[6px] border-b-transparent border-l-[10px] border-l-white ml-0.5" />
                    </div>
                  </div>
                )}
                <button
                  onClick={() => removeImage(i)}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center
                             bg-bg-primary border border-border text-text-muted
                             hover:bg-status-error-dim hover:border-status-error hover:text-status-error
                             opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity"
                  aria-label={`Remove attachment ${i + 1}`}
                >
                  <IconX className="w-3 h-3" />
                </button>
              </div>
            )
          ))}
          {isProcessingImage && (
            <div className="w-[80px] h-[80px] flex items-center justify-center border border-border text-text-muted">
              <span className="text-xs">...</span>
            </div>
          )}
        </div>
      )}

      {/* Input area */}
      <div className="flex gap-2 sm:gap-3 items-end">
        {/* Search toggle (three-state: off → standard → super → off) */}
        <button
          onClick={handleGlobeClick}
          disabled={isStreaming}
          aria-label={`Web search ${searchMode}`}
          title={
            searchMode === 'off' ? 'Web search: off' :
            searchMode === 'standard' ? 'Web search: standard (≤5 queries) — click for SuperSearch' :
            'SuperSearch: on (≤50 queries) — click to disable'
          }
          className={`
            btn-input-action flex items-center justify-center
            w-10 sm:w-12 border transition-all duration-150
            ${isStreaming ? 'opacity-40 cursor-not-allowed' : ''}
            ${searchMode === 'super'
              ? 'bg-[var(--accent-emerald-solid)] border-[var(--accent-emerald-solid)] text-[var(--bg-primary)] shadow-[0_0_16px_var(--accent-emerald-glow)] hover:bg-[var(--accent-emerald-solid-hover)] hover:border-[var(--accent-emerald-solid-hover)]'
              : searchMode === 'standard'
              ? 'bg-[var(--accent-emerald-dim)] border-[var(--accent-emerald-border)] text-[var(--accent-emerald)] shadow-[0_0_12px_var(--accent-emerald-glow)] hover:shadow-[0_0_20px_var(--accent-emerald-glow)]'
              : 'bg-transparent border-border text-text-muted hover:bg-bg-tertiary hover:text-text-secondary'
            }
          `}
        >
          <IconGlobe className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* File attachment button (for models with file upload support) */}
        {supportsFileUpload && (
          <>
            <input
              ref={fileAttachInputRef}
              type="file"
              accept=".pdf,.txt,.csv,.html,.xml,.rtf,.md,.mp3,.wav,.flac,.ogg,.aac,.opus,.py,.js,.ts,.tsx,.jsx,.css,.json,.yaml,.yml,.toml,.sh,.sql,.go,.rs,.java,.c,.cpp,.h,.rb,.php"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              onClick={() => fileAttachInputRef.current?.click()}
              disabled={isStreaming || isProcessingImage}
              aria-label="Attach files"
              className={`
                btn-input-action flex items-center justify-center
                w-10 sm:w-12 border transition-all duration-150
                ${isStreaming || isProcessingImage ? 'opacity-40 cursor-not-allowed' : ''}
                ${attachedImages.some(img => img.type === "file")
                  ? 'bg-[var(--accent-sky-dim)] border-[var(--accent-sky-border)] text-[var(--accent-sky)] shadow-[0_0_12px_var(--accent-sky-glow)] hover:shadow-[0_0_20px_var(--accent-sky-glow)]'
                  : 'bg-transparent border-border text-text-muted hover:bg-bg-tertiary hover:text-text-secondary'
                }
              `}
            >
              <IconPaperclip className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </>
        )}

        {/* Media button (for vision/video models) */}
        {(supportsVision || supportsVideo) && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept={supportsVideo ? "image/*,video/*" : "image/*"}
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isStreaming || isProcessingImage}
              aria-label={supportsVideo ? "Attach images or videos" : "Attach images"}
              className={`
                btn-input-action flex items-center justify-center
                w-10 sm:w-12 border transition-all duration-150
                ${isStreaming || isProcessingImage ? 'opacity-40 cursor-not-allowed' : ''}
                ${attachedImages.some(img => img.type !== "file")
                  ? 'bg-[var(--accent-violet-dim)] border-[var(--accent-violet-border)] text-[var(--accent-violet)] shadow-[0_0_12px_var(--accent-violet-glow)] hover:shadow-[0_0_20px_var(--accent-violet-glow)]'
                  : 'bg-transparent border-border text-text-muted hover:bg-bg-tertiary hover:text-text-secondary'
                }
              `}
            >
              <IconPhoto className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </>
        )}

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder="> Enter message..."
          disabled={isStreaming}
          rows={1}
          className="input textarea-auto flex-1"
        />

        {/* Compact & Fork button */}
        <button
          onClick={() => setShowCompactModal(true)}
          disabled={isStreaming || !currentConversation || messages.length < 3}
          aria-label="Compact and fork conversation"
          className={`
            btn-input-action flex items-center justify-center
            w-10 sm:w-12 border transition-all duration-150
            ${isStreaming || !currentConversation || messages.length < 3 ? 'opacity-40 cursor-not-allowed' : ''}
            bg-transparent border-border text-text-muted hover:bg-bg-tertiary hover:text-text-secondary
          `}
        >
          <IconScissors className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {isStreaming ? (
          <button
            onClick={handleStop}
            className="btn btn-danger btn-input-action flex items-center justify-center gap-2 px-3 sm:px-6"
          >
            <IconStop className="w-4 h-4" />
            <span className={isMobile ? "sr-only" : ""}>Stop</span>
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={!hasContent}
            className="btn btn-primary btn-input-action flex items-center justify-center gap-2 px-3 sm:px-6"
          >
            <IconSend className="w-4 h-4" />
            <span className={isMobile ? "sr-only" : ""}>Send</span>
          </button>
        )}
      </div>
    </div>

    <AnimatePresence>
      {showSuperSearchModal && (
        <SuperSearchConfirmModal
          modelInfo={currentModelInfo}
          onCancel={() => {
            setShowSuperSearchModal(false);
            setSearchMode('off'); // per spec: cancel turns search OFF entirely
          }}
          onConfirm={() => {
            setShowSuperSearchModal(false);
            setSearchMode('super');
          }}
        />
      )}
    </AnimatePresence>

    <AnimatePresence>
      {showCompactModal && currentConversation && (
        <CompactAndForkModal
          messageCount={messages.length}
          initialTailMessageCount={selectionInitialTail ?? pendingCompaction?.tailMessageCount}
          initialHeadMessageCount={selectionInitialHead ?? pendingCompaction?.headMessageCount}
          initialInstructions={pendingCompaction?.instructions}
          autoStart={pendingCompaction?.autoStart}
          nudgeReasoning={pendingCompaction?.nudgeReasoning}
          onSelectInConversation={!pendingCompaction?.autoStart ? handleSelectInConversation : undefined}
          onConfirm={async (tailMessageCount, instructions, headMessageCount, nudgeReasoning) => {
            if (!currentConversation) return;
            setPendingCompaction(null);
            setSelectionInitialTail(undefined);
            setSelectionInitialHead(undefined);
            await compactAndFork(currentConversation.id, tailMessageCount, instructions, headMessageCount, nudgeReasoning);
            setShowCompactModal(false);
          }}
          onCancel={() => {
            setPendingCompaction(null);
            setSelectionInitialTail(undefined);
            setSelectionInitialHead(undefined);
            setShowCompactModal(false);
          }}
        />
      )}
    </AnimatePresence>

    {/* DORMANT: Reasoning warning modal — nudge is now always applied server-side */}
    {/* <AnimatePresence>
      {showReasoningWarning && (
        <ReasoningWarningModal
          onDismiss={() => {
            setShowReasoningWarning(false);
            clearLastCompactionParams();
          }}
          onDeleteAndRetry={handleDeleteAndRetry}
        />
      )}
    </AnimatePresence> */}
    </>
  );
}
