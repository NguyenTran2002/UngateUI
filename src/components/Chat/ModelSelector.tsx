import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "../../contexts/AppContext";
import { ModelInfo, ConversationSettings } from "../../types";
import { ModelSwitchConfirmModal } from "./ModelSwitchConfirmModal";

// Badge component for ZDR/TEE indicators
function Badge({ type }: { type: string }) {
  const isZDR = type === "ZDR";
  const isTEE = type === "TEE";

  return (
    <span
      className={`
        inline-flex items-center px-1.5 py-0.5 text-[length:var(--text-2xs)] font-semibold uppercase tracking-wider
        border
        ${isZDR ? "border-accent-cyan text-accent-cyan bg-accent-cyan-dim" : ""}
        ${isTEE ? "border-accent-amber text-accent-amber bg-accent-amber-dim" : ""}
      `}
      title={isZDR ? "Zero Data Retention" : isTEE ? "Trusted Execution Environment" : type}
    >
      {type}
    </span>
  );
}

// Model option in dropdown
function ModelOption({
  model,
  isSelected,
  onSelect,
}: {
  model: ModelInfo;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={`
        w-full text-left px-3 py-2.5 transition-all duration-150
        border-l-2
        ${isSelected
          ? "bg-accent-cyan-dim border-l-accent-cyan"
          : "border-l-transparent hover:bg-bg-hover hover:border-l-border-bright"
        }
      `}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium ${isSelected ? "text-accent-cyan" : "text-text-primary"}`}>
              {model.display_name}
            </span>
            <div className="flex items-center gap-1">
              {model.badges.map((badge) => (
                <Badge key={badge} type={badge} />
              ))}
            </div>
          </div>
          <div className="text-[length:var(--text-xs)] text-text-muted mt-0.5">
            {model.provider_display} · {Math.round(model.context_window / 1000)}k context
          </div>
        </div>
        {isSelected && (
          <span className="text-accent-cyan text-xs">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="2,6 5,9 10,3" />
            </svg>
          </span>
        )}
      </div>
    </button>
  );
}

export function ModelSelector() {
  const { models, settings, updateSettings, updateConversation, currentConversation, getModelInfo, isStreaming, setPendingPresetId, hasVideoAttachments, hasFileAttachments } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingModel, setPendingModel] = useState<ModelInfo | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const currentModel = getModelInfo(settings.model_id);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  // Close on escape
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      return () => document.removeEventListener("keydown", handleEscape);
    }
  }, [isOpen]);

  const handleSelectModel = useCallback(
    (model: ModelInfo) => {
      if (model.id !== settings.model_id) {
        // Show confirmation modal
        setPendingModel(model);
      }
      setIsOpen(false);
    },
    [settings.model_id]
  );

  const handleConfirmSwitch = useCallback(
    (newSettings: ConversationSettings, presetId: string) => {
      if (currentConversation) {
        // Existing conversation: update both preset_id and settings atomically
        // This ensures currentConversation.preset_id is updated in local state,
        // so isSettingsDirty correctly finds the preset in the new model's list
        updateConversation({ preset_id: presetId, settings: newSettings });
      } else {
        // New conversation: use pending state (no conversation record yet)
        updateSettings(newSettings);
        setPendingPresetId(presetId);
      }
      setPendingModel(null);
    },
    [currentConversation, updateConversation, updateSettings, setPendingPresetId]
  );

  const handleCancelSwitch = useCallback(() => {
    setPendingModel(null);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isStreaming}
        className={`
          btn flex items-center gap-2 py-2 px-3
          ${isOpen ? "border-accent-cyan text-accent-cyan" : ""}
          ${isStreaming ? "opacity-50 cursor-not-allowed" : ""}
        `}
      >
        {/* Status indicator */}
        <span className="w-2 h-2 rounded-full bg-status-success glow-success flex-shrink-0" />

        {/* Model name */}
        <span className="text-xs max-w-[120px] sm:max-w-none truncate">{currentModel.display_name}</span>

        {/* Badges - hidden on mobile */}
        <div className="hidden sm:flex items-center gap-1">
          {currentModel.badges.map((badge) => (
            <Badge key={badge} type={badge} />
          ))}
        </div>

        {/* Chevron */}
        <svg
          className={`w-3 h-3 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
          viewBox="0 0 12 12"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <polyline points="3,4 6,7 9,4" />
        </svg>
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            className="absolute top-full left-0 mt-1 z-50 min-w-[280px] max-w-[calc(100vw-1.5rem)]"
          >
            <div className="bg-bg-secondary border border-border shadow-lg overflow-hidden">
              {/* Header */}
              <div className="px-3 py-2 border-b border-border bg-bg-tertiary">
                <span className="text-[length:var(--text-xs)] uppercase tracking-widest text-text-muted font-medium">
                  Select Model
                </span>
              </div>

              {/* Options */}
              <div className="py-1">
                {models.map((model) => (
                  <ModelOption
                    key={model.id}
                    model={model}
                    isSelected={model.id === settings.model_id}
                    onSelect={() => handleSelectModel(model)}
                  />
                ))}
              </div>

              {/* Footer with context info */}
              <div className="px-3 py-2 border-t border-border bg-bg-tertiary">
                <div className="text-[length:var(--text-xs)] text-text-muted">
                  <span className="text-accent-cyan">{Math.round(currentModel.context_window / 1000)}k</span>
                  {" "}tokens · ${currentModel.input_price_per_m.toFixed(2)}/M in · ${currentModel.output_price_per_m.toFixed(2)}/M out
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Model Switch Confirmation Modal */}
      <AnimatePresence>
        {pendingModel && (
          <ModelSwitchConfirmModal
            currentModel={currentModel}
            newModel={pendingModel}
            hasVideoAttachments={hasVideoAttachments}
            hasFileAttachments={hasFileAttachments}
            onCancel={handleCancelSwitch}
            onConfirm={handleConfirmSwitch}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
