import { useState, useCallback, useRef, useEffect } from "react";
import { useApp } from "../../contexts/AppContext";
import { ImageAttachment, BuildConversationMessage } from "../../types";
import { processImageFile } from "../../utils/imageResize";
import { getImageSrc } from "../../utils/imageUtils";
import { buildRejection, buildModelUnsupportedError, buildProcessingFailedError } from "../../utils/mediaErrors";
import { IconX, IconPhoto, IconPlus, IconCheck, IconUser, IconBot } from "../Icons";

export function ConversationBuilder() {
  const {
    builderMessages,
    setBuilderMessages,
    finishBuilding,
    settings,
    getModelInfo,
    setMediaError,
  } = useApp();

  const [activeRole, setActiveRole] = useState<"user" | "assistant" | null>(null);
  const [draftContent, setDraftContent] = useState("");
  const [draftImages, setDraftImages] = useState<ImageAttachment[]>([]);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const modelInfo = getModelInfo(settings.model_id);
  const supportsVision = modelInfo.supports_vision;

  // Auto-focus textarea when role is selected
  useEffect(() => {
    if (activeRole) {
      setTimeout(() => textareaRef.current?.focus(), 0);
    }
  }, [activeRole]);

  // Auto-resize textarea
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
    }
  }, [draftContent]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [builderMessages]);

  // Process image files (reuse pattern from InputArea)
  const processFiles = useCallback(async (files: FileList | File[]) => {
    if (!supportsVision) {
      setMediaError(buildModelUnsupportedError(modelInfo.short_name));
      return;
    }
    setIsProcessingImage(true);
    try {
      const fileArray = Array.from(files);
      const newImages: ImageAttachment[] = [];
      const rejections: { fileName?: string; message: string; suggestion: string }[] = [];
      for (const file of fileArray) {
        // Builder only supports images (no video)
        const rejection = buildRejection(file, false);
        if (rejection) {
          rejections.push(rejection);
          continue;
        }
        const processed = await processImageFile(file);
        newImages.push(processed);
      }
      if (newImages.length > 0) {
        setDraftImages((prev) => [...prev, ...newImages]);
      }
      if (rejections.length > 0) {
        setMediaError({ title: "File Not Accepted", errors: rejections });
      }
    } catch (err) {
      console.error("Failed to process image:", err);
      setMediaError(buildProcessingFailedError());
    } finally {
      setIsProcessingImage(false);
    }
  }, [supportsVision, modelInfo.short_name, setMediaError]);

  // Handle paste with images
  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    if (activeRole !== "user") return;
    const files = e.clipboardData.files;
    if (files.length === 0) return;
    const mediaFiles = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    if (mediaFiles.length === 0) return;
    if (!supportsVision) {
      setMediaError(buildModelUnsupportedError(modelInfo.short_name));
      return;
    }
    e.preventDefault();
    processFiles(mediaFiles);
  }, [supportsVision, activeRole, processFiles, modelInfo.short_name, setMediaError]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFiles(files);
    }
    e.target.value = "";
  }, [processFiles]);

  const removeImage = useCallback((index: number) => {
    setDraftImages((prev) => prev.filter((_, i) => i !== index));
  }, []);

  // Save current draft as a message
  const handleSave = useCallback(() => {
    if (!activeRole || !draftContent.trim()) return;

    const newMessage: BuildConversationMessage = {
      role: activeRole,
      content: draftContent.trim(),
      images: draftImages.length > 0 ? draftImages : undefined,
    };

    setBuilderMessages((prev) => [...prev, newMessage]);
    setDraftContent("");
    setDraftImages([]);
    setActiveRole(null);
  }, [activeRole, draftContent, draftImages, setBuilderMessages]);

  // Cancel current draft
  const handleCancel = useCallback(() => {
    setDraftContent("");
    setDraftImages([]);
    setActiveRole(null);
  }, []);

  // Delete a message by index
  const handleDeleteMessage = useCallback((index: number) => {
    setBuilderMessages((prev) => prev.filter((_, idx) => idx !== index));
  }, [setBuilderMessages]);

  // Handle keyboard shortcuts in textarea
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    }
  }, [handleCancel]);

  const hasDraftContent = !!draftContent.trim();

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Message list area (scrollable) */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
        {builderMessages.length === 0 && !activeRole && (
          <div className="flex flex-col items-center justify-center h-full text-text-muted">
            <div className="text-xs uppercase tracking-widest mb-2">&gt; conversation builder</div>
            <p className="text-sm text-text-tertiary text-center max-w-md">
              Add messages to pre-fill a conversation. Use this to set up context,
              paste existing conversations, or create few-shot examples.
            </p>
          </div>
        )}

        {builderMessages.map((msg, i) => (
          <BuilderMessagePreview
            key={i}
            message={msg}
            index={i}
            modelShortName={modelInfo.short_name}
            onDelete={handleDeleteMessage}
          />
        ))}
      </div>

      {/* Builder controls area (bottom) */}
      <div className="flex-shrink-0 border-t border-border bg-bg-secondary p-3 sm:p-4 lg:p-6">
        {activeRole ? (
          <div>
            {/* Image preview strip */}
            {draftImages.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {draftImages.map((img, i) => (
                  <div key={i} className="relative group w-[80px] h-[80px] flex-shrink-0">
                    <img
                      src={getImageSrc(img)}
                      alt={`Attachment ${i + 1}`}
                      className="w-full h-full object-cover border border-[var(--accent-violet-border)]"
                    />
                    <button
                      onClick={() => removeImage(i)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 flex items-center justify-center
                                 bg-bg-primary border border-border text-text-muted
                                 hover:bg-status-error-dim hover:border-status-error hover:text-status-error
                                 opacity-0 group-hover:opacity-100 group-active:opacity-100 transition-opacity"
                      aria-label={`Remove image ${i + 1}`}
                    >
                      <IconX className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {isProcessingImage && (
                  <div className="w-[80px] h-[80px] flex items-center justify-center border border-border text-text-muted">
                    <span className="text-xs">...</span>
                  </div>
                )}
              </div>
            )}

            {/* Role label */}
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-[length:var(--text-xs)] uppercase tracking-widest ${
                activeRole === "user" ? "text-accent-amber" : "text-accent-cyan"
              }`}>
                {activeRole === "user" ? "user message" : "assistant message"}
              </span>
            </div>

            {/* Input row */}
            <div className="flex gap-2 sm:gap-3 items-end">
              {/* Photo button (only for user messages on vision models) */}
              {activeRole === "user" && supportsVision && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isProcessingImage}
                    aria-label="Attach images"
                    className={`
                      btn-input-action flex items-center justify-center
                      w-10 sm:w-12 border transition-all duration-150
                      ${isProcessingImage ? 'opacity-40 cursor-not-allowed' : ''}
                      ${draftImages.length > 0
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
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                onKeyDown={handleKeyDown}
                onPaste={handlePaste}
                placeholder={activeRole === "user" ? "> Type or paste user message..." : "> Type or paste assistant message..."}
                rows={1}
                className="input textarea-auto flex-1"
              />

              <button
                onClick={handleCancel}
                className="btn btn-input-action flex items-center justify-center gap-2 px-3 sm:px-6"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!hasDraftContent}
                className="btn btn-primary btn-input-action flex items-center justify-center gap-2 px-3 sm:px-6"
              >
                <IconCheck className="w-4 h-4" />
                Save
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Add message buttons — assistant left (like left-aligned bubbles), user right (like right-aligned bubbles) */}
            <div className="flex gap-3">
              <button
                onClick={() => setActiveRole("assistant")}
                className="flex-1 flex items-center justify-center gap-2 py-2.5
                           font-mono text-xs font-medium uppercase tracking-wider
                           border cursor-pointer transition-all duration-150"
                style={{
                  background: "var(--accent-cyan-dim)",
                  borderColor: "var(--accent-cyan)",
                  color: "var(--accent-cyan)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--accent-cyan-glow)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--accent-cyan-dim)";
                }}
              >
                <IconBot className="w-4 h-4" />
                Add Assistant Message
              </button>
              <button
                onClick={() => setActiveRole("user")}
                className="flex-1 flex items-center justify-center gap-2 py-2.5
                           font-mono text-xs font-medium uppercase tracking-wider
                           border cursor-pointer transition-all duration-150"
                style={{
                  background: "var(--accent-amber-dim)",
                  borderColor: "var(--accent-amber)",
                  color: "var(--accent-amber)",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--accent-amber-glow)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--accent-amber-dim)";
                }}
              >
                <IconUser className="w-4 h-4" />
                Add User Message
              </button>
            </div>

            {/* Done Building button */}
            {builderMessages.length >= 1 && (
              <button
                onClick={finishBuilding}
                className="btn btn-primary w-full flex items-center justify-center gap-2 py-3
                           text-sm font-semibold tracking-wider uppercase"
              >
                <IconPlus className="w-4 h-4" />
                Done Building ({builderMessages.length} {builderMessages.length === 1 ? "message" : "messages"})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Message preview bubble sub-component
interface BuilderMessagePreviewProps {
  message: BuildConversationMessage;
  index: number;
  modelShortName: string;
  onDelete: (index: number) => void;
}

function BuilderMessagePreview({ message, index, modelShortName, onDelete }: BuilderMessagePreviewProps) {
  const isUser = message.role === "user";

  return (
    <div className={`mb-4 group ${isUser ? "max-w-[min(48rem,85%)] ml-auto" : "max-w-[min(56rem,92%)]"}`}>
      {/* Header */}
      <div
        className={`flex items-center gap-2 mb-2 text-[length:var(--text-xs)] uppercase tracking-widest ${isUser ? "justify-end" : ""}`}
      >
        {!isUser && (
          <span className="text-accent-cyan">{modelShortName}</span>
        )}
        {isUser && <span className="text-accent-amber">you</span>}
        <span className="text-text-tertiary">#{index + 1}</span>
      </div>

      {/* Image thumbnails for user messages */}
      {isUser && message.images && message.images.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2 justify-end">
          {message.images.map((img, i) => (
            <div
              key={i}
              className="w-[80px] h-[80px] overflow-hidden border border-border flex-shrink-0"
            >
              <img
                src={getImageSrc(img)}
                alt={`Attachment ${i + 1}`}
                className="w-full h-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      {/* Content bubble */}
      <div
        className={`
          relative p-3 sm:p-4 text-[length:var(--text-base)] leading-relaxed border
          ${isUser
            ? "bg-bg-tertiary border-accent-amber border-l-[3px]"
            : "bg-bg-secondary border-border border-l-[3px] border-l-accent-cyan"
          }
        `}
      >
        {/* Delete button */}
        <button
          onClick={() => onDelete(index)}
          className={`absolute top-2 right-2 w-6 h-6 flex items-center justify-center
                     text-text-muted hover:bg-status-error-dim hover:text-status-error
                     border border-transparent hover:border-status-error
                     opacity-0 group-hover:opacity-100 group-active:opacity-100
                     transition-all duration-150`}
          aria-label={`Delete message ${index + 1}`}
        >
          <IconX className="w-3.5 h-3.5" />
        </button>

        {/* Message content (plain text preview, truncated) */}
        <div className="whitespace-pre-wrap break-words line-clamp-4 pr-6 text-text-primary">
          {message.content || (message.images && message.images.length > 0 ? "(image only)" : "")}
        </div>
      </div>
    </div>
  );
}
