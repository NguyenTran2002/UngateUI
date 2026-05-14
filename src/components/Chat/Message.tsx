import { useState, useCallback, useRef, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import { Message as MessageType, SearchResult, ImageAttachment, SearchMode } from "../../types";
import { SuperSearchConfirmModal } from "./SuperSearchConfirmModal";
import { useApp } from "../../contexts/AppContext";
import { MessageStats } from "./MessageStats";
import { MessageActions } from "./MessageActions";
import { ReasoningBlock } from "./ReasoningBlock";
import { SearchBlock } from "./SearchBlock";
import { SourcesList } from "./SourcesList";
import { Markdown } from "../Markdown";
import { IconX, IconPhoto, IconGlobe, IconFile, IconDownload } from "../Icons";
import { processImageFile, processVideoFile, isFileType, processFile } from "../../utils/imageResize";
import { getImageSrc, getVideoSrc, formatFileSize, downloadFile } from "../../utils/imageUtils";
import { isTextPreviewable } from "../../utils/imageResize";
import { buildRejection, buildModelUnsupportedError, buildProcessingFailedError } from "../../utils/mediaErrors";
import { formatMessageTime } from "../../utils/formatMessageTime";

function getCodeLanguage(filename: string): string {
  const ext = filename.lastIndexOf(".") >= 0 ? filename.slice(filename.lastIndexOf(".") + 1).toLowerCase() : "";
  const langMap: Record<string, string> = {
    py: "python", js: "javascript", ts: "typescript", tsx: "tsx", jsx: "jsx",
    css: "css", json: "json", yaml: "yaml", yml: "yaml", toml: "toml",
    sh: "bash", sql: "sql", go: "go", rs: "rust", java: "java",
    c: "c", cpp: "cpp", h: "c", rb: "ruby", php: "php",
  };
  return langMap[ext] || "text";
}

function FileAttachmentPill({ img }: { img: ImageAttachment }) {
  const [expanded, setExpanded] = useState(false);
  const hasPreview = !!img.text_preview && img.filename && isTextPreviewable(img.filename);
  const isCode = img.filename ? !([".txt", ".csv", ".md"].some(e => img.filename!.toLowerCase().endsWith(e))) && isTextPreviewable(img.filename) : false;

  return (
    <div className="max-w-[320px]">
      <div className="flex items-center gap-2 px-3 py-2 border border-[var(--accent-sky-border)] bg-[var(--accent-sky-dim)] text-sm">
        <IconFile className="w-4 h-4 text-[var(--accent-sky)] flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <button
            onClick={() => hasPreview && setExpanded(!expanded)}
            className={`truncate text-text-primary text-xs block max-w-full text-left ${hasPreview ? "hover:text-[var(--accent-sky)] cursor-pointer" : "cursor-default"}`}
          >
            {img.filename || "file"}
          </button>
          {img.file_size != null && (
            <div className="text-text-muted text-[length:var(--text-xs)]">{formatFileSize(img.file_size)}</div>
          )}
        </div>
        <button
          onClick={() => downloadFile(img)}
          className="w-5 h-5 flex items-center justify-center text-text-muted hover:text-[var(--accent-sky)] transition-colors flex-shrink-0"
          aria-label={`Download ${img.filename || "file"}`}
        >
          <IconDownload className="w-3.5 h-3.5" />
        </button>
      </div>
      {hasPreview && expanded && (
        <div className="border border-t-0 border-[var(--accent-sky-border)] bg-bg-secondary max-h-[280px] overflow-auto">
          {img.filename?.toLowerCase().endsWith(".md") ? (
            <div className="p-3 text-xs">
              <Markdown content={img.text_preview!} />
            </div>
          ) : isCode ? (
            <pre className="p-3 text-xs overflow-x-auto"><code className={`language-${getCodeLanguage(img.filename!)}`}>{img.text_preview}</code></pre>
          ) : (
            <pre className="p-3 text-xs whitespace-pre-wrap">{img.text_preview}</pre>
          )}
        </div>
      )}
    </div>
  );
}

interface MessageProps {
  message: MessageType;
  isLastUser: boolean;
  isLastAssistant: boolean;
  isStreaming: boolean;
  streamingReasoning?: string;
  isReasoning?: boolean;
  searchCostUsd?: number; // Search API cost for this message pair
  precedingUserMessage?: MessageType; // The user message before this assistant message (for search data)
  searchResultsMap?: Map<number, SearchResult>; // Cumulative search results map for cross-search citation rendering
  interactionDisabled?: boolean; // Suppress edit/copy/delete actions (e.g., during boundary selection mode)
  compact?: boolean; // Hide role header and reasoning block (e.g., bookmark list preview)
}

export function Message({
  message,
  isLastUser,
  isLastAssistant,
  isStreaming,
  streamingReasoning,
  isReasoning,
  searchCostUsd,
  precedingUserMessage,
  searchResultsMap,
  interactionDisabled,
  compact,
}: MessageProps) {
  const {
    editMessage,
    editAssistantMessage,
    saveUserMessageOnly,
    regenerateResponse,
    toggleBookmark,
    messages,
    setDeleteModal,
    currentConversation,
    settings,
    getModelInfo,
    setMediaError,
  } = useApp();

  // Get current model info for assistant messages
  const modelInfo = getModelInfo(settings.model_id);
  const modelShortName = modelInfo.short_name;
  const supportsReasoning = modelInfo.supports_reasoning;
  const supportsVision = modelInfo.supports_vision;
  const supportsVideo = modelInfo.supports_video;
  const supportsFileUpload = modelInfo.supports_file_upload;
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [editImages, setEditImages] = useState<ImageAttachment[]>([]);
  const [editSearchMode, setEditSearchMode] = useState<SearchMode>('off');
  const [showEditSuperSearchModal, setShowEditSuperSearchModal] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<ImageAttachment | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  // Close lightbox on Escape
  useEffect(() => {
    if (!lightboxImage) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxImage]);

  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";

  // Handle copy
  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [message.content]);

  // Auto-resize textarea to fit content
  const resizeTextarea = useCallback(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, []);

  // Derive initial search mode from existing message metadata.
  const messageSearchMode: SearchMode = message.search?.enabled
    ? (message.search.mode === 'super' ? 'super' : 'standard')
    : 'off';

  // Handle edit
  const handleStartEdit = useCallback(() => {
    setEditContent(message.content);
    setEditImages(message.images ?? []);
    setEditSearchMode(messageSearchMode);
    setIsEditing(true);
    setTimeout(() => {
      textareaRef.current?.focus({ preventScroll: true });
      textareaRef.current?.select();
      resizeTextarea();
    }, 0);
  }, [message.content, message.images, message.search, messageSearchMode, resizeTextarea]);

  const handleSaveEdit = useCallback(() => {
    const messageIndex = messages.findIndex((m) => m === message);
    if (messageIndex !== -1) {
      if (isAssistant) {
        // Assistant messages: save only on text change
        if (editContent.trim() && editContent !== message.content) {
          editAssistantMessage(messageIndex, editContent.trim());
        }
      } else {
        // User messages: always resend (Save & Regenerate)
        editMessage(messageIndex, editContent.trim(), editImages, editSearchMode);
      }
    }
    setIsEditing(false);
  }, [editContent, editImages, editSearchMode, message, messages, editMessage, editAssistantMessage, isAssistant]);

  const handleSaveOnly = useCallback(() => {
    if (isAssistant) return;
    const messageIndex = messages.findIndex((m) => m === message);
    if (messageIndex !== -1) {
      saveUserMessageOnly(messageIndex, editContent.trim(), editImages);
    }
    setIsEditing(false);
  }, [editContent, editImages, message, messages, saveUserMessageOnly, isAssistant]);

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false);
    setEditContent(message.content);
    setEditImages(message.images ?? []);
    setEditSearchMode(messageSearchMode);
  }, [message.content, message.images, messageSearchMode]);

  // Globe click in edit mode: same three-state cycle as InputArea.
  const handleEditGlobeClick = useCallback(() => {
    if (editSearchMode === 'off') {
      setEditSearchMode('standard');
    } else if (editSearchMode === 'standard') {
      setShowEditSuperSearchModal(true);
    } else {
      setEditSearchMode('off');
    }
  }, [editSearchMode]);

  // Image/file processing for edit mode
  const processEditFiles = useCallback(async (files: FileList | File[]) => {
    if (!supportsVision && !supportsVideo && !supportsFileUpload) {
      setMediaError(buildModelUnsupportedError(modelInfo.short_name));
      return;
    }
    setIsProcessingImage(true);
    try {
      const fileArray = Array.from(files);
      const newAttachments: ImageAttachment[] = [];
      const rejections: { fileName?: string; message: string; suggestion: string }[] = [];
      for (const file of fileArray) {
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
        setEditImages((prev) => [...prev, ...newAttachments]);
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
  }, [supportsVision, supportsVideo, supportsFileUpload, modelInfo.short_name, setMediaError]);

  const handleEditPaste = useCallback((e: React.ClipboardEvent) => {
    const files = e.clipboardData.files;
    if (files.length === 0) return;
    const acceptableFiles = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/") || (supportsFileUpload && isFileType(f))
    );
    if (acceptableFiles.length === 0) return;
    if (!supportsVision && !supportsVideo && !supportsFileUpload) {
      setMediaError(buildModelUnsupportedError(modelInfo.short_name));
      return;
    }
    e.preventDefault();
    processEditFiles(acceptableFiles);
  }, [supportsVision, supportsVideo, supportsFileUpload, processEditFiles, modelInfo.short_name, setMediaError]);

  // Drag-and-drop handlers for edit mode — intercept drops before they reach MessageList
  const editDragCounterRef = useRef(0);
  const [isEditDragging, setIsEditDragging] = useState(false);

  const handleEditDragEnter = useCallback((e: React.DragEvent) => {
    if (!isEditing || !isUser || (!supportsVision && !supportsVideo && !supportsFileUpload)) return;
    e.preventDefault();
    e.stopPropagation();
    editDragCounterRef.current++;
    if (e.dataTransfer.types.includes("Files")) {
      setIsEditDragging(true);
    }
  }, [isEditing, isUser, supportsVision, supportsVideo, supportsFileUpload]);

  const handleEditDragLeave = useCallback((e: React.DragEvent) => {
    if (!isEditing || !isUser || (!supportsVision && !supportsVideo && !supportsFileUpload)) return;
    e.preventDefault();
    e.stopPropagation();
    editDragCounterRef.current--;
    if (editDragCounterRef.current === 0) {
      setIsEditDragging(false);
    }
  }, [isEditing, isUser, supportsVision, supportsVideo, supportsFileUpload]);

  const handleEditDragOver = useCallback((e: React.DragEvent) => {
    if (!isEditing || !isUser || (!supportsVision && !supportsVideo && !supportsFileUpload)) return;
    e.preventDefault();
    e.stopPropagation();
  }, [isEditing, isUser, supportsVision, supportsVideo, supportsFileUpload]);

  const handleEditDrop = useCallback((e: React.DragEvent) => {
    if (!isEditing || !isUser || (!supportsVision && !supportsVideo && !supportsFileUpload)) return;
    e.preventDefault();
    e.stopPropagation();
    editDragCounterRef.current = 0;
    setIsEditDragging(false);

    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/") || f.type.startsWith("video/") || isFileType(f)
    );
    if (files.length > 0) {
      processEditFiles(files);
    }
  }, [isEditing, isUser, supportsVision, supportsVideo, supportsFileUpload, processEditFiles]);

  // Check if preceding user message has search data (for assistant messages)
  const hasSearchData = !!precedingUserMessage?.search;

  // Handle regenerate - uses reuse mode when search data exists
  const handleRegenerate = useCallback(() => {
    if (hasSearchData) {
      regenerateResponse('reuse');
    } else {
      regenerateResponse('none');
    }
  }, [regenerateResponse, hasSearchData]);

  // Handle re-search - executes fresh search
  const handleResearch = useCallback(() => {
    regenerateResponse('fresh');
  }, [regenerateResponse]);

  // Handle delete - shows confirmation modal for single message
  const handleDelete = useCallback(() => {
    if (currentConversation) {
      const messageIndex = messages.findIndex((m) => m === message);
      if (messageIndex !== -1) {
        setDeleteModal({
          type: "message",
          id: currentConversation.id,
          messageIndex,
        });
      }
    }
  }, [currentConversation, messages, message, setDeleteModal]);

  const handleToggleBookmark = useCallback(() => {
    const idx = messages.findIndex((m) => m === message);
    if (idx !== -1) toggleBookmark(idx);
  }, [messages, message, toggleBookmark]);

  return (
    <div
      className={`${isUser ? "max-w-[min(48rem,85%)] ml-auto" : "max-w-[min(56rem,92%)]"} ${isEditDragging ? "relative" : ""}`}
      onDragEnter={handleEditDragEnter}
      onDragLeave={handleEditDragLeave}
      onDragOver={handleEditDragOver}
      onDrop={handleEditDrop}
    >
      {/* Header */}
      {!compact && (
        <div
          className={`flex items-center gap-2 mb-2 text-[length:var(--text-xs)] uppercase tracking-widest ${isUser ? "justify-end" : ""}`}
        >
          {isUser && message.created_at && (
            <span className="text-text-muted normal-case tracking-normal">
              {formatMessageTime(message.created_at)} ·
            </span>
          )}
          {!isUser && (
            <span className="text-accent-cyan">{modelShortName}</span>
          )}
          {isUser && <span className="text-accent-amber">you</span>}
          {!isUser && message.created_at && (
            <span className="text-text-muted normal-case tracking-normal">
              · {formatMessageTime(message.created_at)}
            </span>
          )}
        </div>
      )}

      {/* Media thumbnails for user messages (above the bubble) */}
      {isUser && !isEditing && message.images && message.images.length > 0 && (
        <>
          {/* Image/video thumbnails */}
          {message.images.some(img => img.type !== "file") && (
            <div className="flex flex-wrap gap-2 mb-2 justify-end">
              {message.images.filter(img => img.type !== "file").map((img, i) => (
                <button
                  key={i}
                  onClick={() => setLightboxImage(img)}
                  className="relative w-[120px] h-[120px] overflow-hidden border border-border hover:border-accent-violet transition-colors cursor-pointer flex-shrink-0"
                >
                  <img
                    src={getImageSrc(img)}
                    alt={`Attachment ${i + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {img.type === "video" && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-black/60 flex items-center justify-center">
                        <div className="w-0 h-0 border-t-[7px] border-t-transparent border-b-[7px] border-b-transparent border-l-[12px] border-l-white ml-0.5" />
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
          {/* File attachment pills */}
          {message.images.some(img => img.type === "file") && (
            <div className="flex flex-col gap-1.5 mb-2 items-end">
              {message.images.filter(img => img.type === "file").map((img, i) => (
                <FileAttachmentPill key={i} img={img} />
              ))}
            </div>
          )}
        </>
      )}

      {/* Content */}
      <div
        className={`
          message-content
          p-3 sm:p-4 text-[length:var(--text-base)] leading-relaxed
          border
          ${isUser ? "user-content bg-bg-tertiary border-accent-amber border-l-[3px]" : "assistant-content bg-bg-secondary border-border border-l-[3px] border-l-accent-cyan"}
        `}
      >
        {isEditing ? (
          <div className="space-y-3 relative">
            {/* Drop zone overlay for editing */}
            {isEditDragging && supportsVision && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-bg-primary/80 border-2 border-dashed border-[var(--accent-violet)] pointer-events-none">
                <div className="flex items-center gap-2 text-[var(--accent-violet)]">
                  <IconPhoto className="w-5 h-5" />
                  <span className="text-xs font-medium uppercase tracking-wider">Drop images</span>
                </div>
              </div>
            )}
            {/* Show search and reasoning blocks (read-only) when editing assistant messages */}
            {isAssistant && precedingUserMessage?.search && (
              <SearchBlock searchData={precedingUserMessage.search} />
            )}
            {isAssistant && supportsReasoning && message.reasoning_content && !compact && (
              <ReasoningBlock
                content={message.reasoning_content}
                isStreaming={false}
              />
            )}
            {/* Editable media preview strip (user messages only) */}
            {isUser && (editImages.length > 0 || isProcessingImage) && (
              <div className="flex flex-wrap gap-2">
                {editImages.map((img, i) => (
                  img.type === "file" ? (
                    <div key={i} className="flex items-center gap-2 px-3 py-2 border border-[var(--accent-sky-border)] bg-[var(--accent-sky-dim)] text-sm max-w-[240px]">
                      <IconFile className="w-4 h-4 text-[var(--accent-sky)] flex-shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-text-primary text-xs">{img.filename || "file"}</div>
                        {img.file_size != null && (
                          <div className="text-text-muted text-[length:var(--text-xs)]">{formatFileSize(img.file_size)}</div>
                        )}
                      </div>
                      <button
                        onClick={() => setEditImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="w-4 h-4 flex items-center justify-center text-text-muted hover:text-status-error transition-colors flex-shrink-0"
                        aria-label={`Remove ${img.filename || "file"}`}
                      >
                        <IconX className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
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
                        onClick={() => setEditImages((prev) => prev.filter((_, idx) => idx !== i))}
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
            <textarea
              ref={textareaRef}
              value={editContent}
              onChange={(e) => {
                setEditContent(e.target.value);
                resizeTextarea();
              }}
              onPaste={handleEditPaste}
              className="w-full bg-bg-primary border border-border p-3 text-text-primary resize-none focus:outline-none focus:border-accent-cyan overflow-hidden"
            />
            <div className="flex gap-2 justify-end">
              {/* Left-aligned toggle buttons for user messages */}
              {isUser && (
                <div className="flex gap-2 mr-auto">
                  {/* Search toggle (three-state: off → standard → super → off) */}
                  <button
                    onClick={handleEditGlobeClick}
                    aria-label={`Web search ${editSearchMode}`}
                    title={
                      editSearchMode === 'off' ? 'Web search: off' :
                      editSearchMode === 'standard' ? 'Web search: standard (≤5 queries) — click for SuperSearch' :
                      'SuperSearch: on (≤50 queries) — click to disable'
                    }
                    className={`
                      btn-input-action flex items-center justify-center
                      w-10 border transition-all duration-150 cursor-pointer
                      ${editSearchMode === 'super'
                        ? 'bg-[var(--accent-emerald-solid)] border-[var(--accent-emerald-solid)] text-[var(--bg-primary)] shadow-[0_0_16px_var(--accent-emerald-glow)] hover:bg-[var(--accent-emerald-solid-hover)] hover:border-[var(--accent-emerald-solid-hover)]'
                        : editSearchMode === 'standard'
                        ? 'bg-[var(--accent-emerald-dim)] border-[var(--accent-emerald-border)] text-[var(--accent-emerald)] shadow-[0_0_12px_var(--accent-emerald-glow)] hover:shadow-[0_0_20px_var(--accent-emerald-glow)]'
                        : 'bg-transparent border-border text-text-muted hover:bg-bg-tertiary hover:text-text-secondary'
                      }
                    `}
                  >
                    <IconGlobe className="w-4 h-4" />
                  </button>
                  {/* Media button (vision/video models) */}
                  {(supportsVision || supportsVideo) && (
                    <>
                      <input
                        ref={editFileInputRef}
                        type="file"
                        accept={supportsVideo ? "image/*,video/*" : "image/*"}
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          if (e.target.files && e.target.files.length > 0) {
                            processEditFiles(e.target.files);
                          }
                          e.target.value = "";
                        }}
                      />
                      <button
                        onClick={() => editFileInputRef.current?.click()}
                        disabled={isProcessingImage}
                        aria-label="Attach images"
                        className={`
                          btn-input-action flex items-center justify-center
                          w-10 border transition-all duration-150 cursor-pointer
                          ${isProcessingImage ? 'opacity-40 cursor-not-allowed' : ''}
                          ${editImages.length > 0
                            ? 'bg-[var(--accent-violet-dim)] border-[var(--accent-violet-border)] text-[var(--accent-violet)] shadow-[0_0_12px_var(--accent-violet-glow)] hover:shadow-[0_0_20px_var(--accent-violet-glow)]'
                            : 'bg-transparent border-border text-text-muted hover:bg-bg-tertiary hover:text-text-secondary'
                          }
                        `}
                      >
                        <IconPhoto className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              )}
              <button onClick={handleCancelEdit} className="btn py-2 px-4">
                Cancel
              </button>
              {!isAssistant && (
                <button onClick={handleSaveOnly} className="btn py-2 px-4">
                  Save
                </button>
              )}
              <button
                onClick={handleSaveEdit}
                className="btn btn-primary py-2 px-4"
              >
                {isAssistant ? "Save" : "Save & Regenerate"}
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Search block for assistant messages when search was used */}
            {isAssistant && precedingUserMessage?.search && (
              <SearchBlock searchData={precedingUserMessage.search} />
            )}
            {/* Reasoning block for reasoning models */}
            {isAssistant && supportsReasoning && !compact && (
              <ReasoningBlock
                content={
                  isStreaming && streamingReasoning
                    ? streamingReasoning
                    : message.reasoning_content || ""
                }
                isStreaming={isStreaming && (isReasoning ?? false)}
              />
            )}
            <Markdown
              content={message.content}
              searchResultsMap={searchResultsMap}
            />
            {isStreaming && !isReasoning && (
              <span className="inline-block w-2 h-4 bg-accent-cyan ml-0.5 animate-blink shadow-[0_0_10px_rgba(34,211,238,0.4)]" />
            )}
          </>
        )}
      </div>

      {/* Sources list (assistant messages with search, not streaming) */}
      {isAssistant && !isStreaming && precedingUserMessage?.search && (
        <SourcesList searchData={precedingUserMessage.search} />
      )}

      {/* Stats (assistant only, not streaming) */}
      {isAssistant && message.stats && !isStreaming && (
        <MessageStats stats={message.stats} searchCostUsd={searchCostUsd} />
      )}

      {/* Actions */}
      {!isEditing && !isStreaming && !interactionDisabled && (
        <MessageActions
          isUser={isUser}
          isLastUser={isLastUser}
          isLastAssistant={isLastAssistant}
          copied={copied}
          bookmarked={!!message.bookmarked}
          hasSearchData={hasSearchData}
          onCopy={handleCopy}
          onEdit={handleStartEdit}
          onRegenerate={handleRegenerate}
          onResearch={handleResearch}
          onDelete={handleDelete}
          onToggleBookmark={handleToggleBookmark}
        />
      )}

      {/* Media lightbox */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
          onClick={() => setLightboxImage(null)}
        >
          <button
            onClick={() => setLightboxImage(null)}
            className="absolute top-4 right-4 text-white/70 hover:text-white transition-colors"
            aria-label="Close lightbox"
          >
            <IconX className="w-8 h-8" />
          </button>
          {lightboxImage.type === "video" ? (
            <video
              src={getVideoSrc(lightboxImage)}
              controls
              autoPlay
              className="max-w-[90vw] max-h-[90vh] object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <img
              src={getImageSrc(lightboxImage)}
              alt="Full size"
              className="max-w-[90vw] max-h-[90vh] object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          )}
        </div>
      )}

      <AnimatePresence>
        {showEditSuperSearchModal && (
          <SuperSearchConfirmModal
            modelInfo={modelInfo}
            onCancel={() => {
              setShowEditSuperSearchModal(false);
              setEditSearchMode('off');
            }}
            onConfirm={() => {
              setShowEditSuperSearchModal(false);
              setEditSearchMode('super');
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
