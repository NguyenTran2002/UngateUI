import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { IconX, IconAlertTriangle } from "../Icons";
import { ModelInfo, SettingsPreset } from "../../types";
import * as api from "../../utils/api";

interface ModelSwitchConfirmModalProps {
  currentModel: ModelInfo;
  newModel: ModelInfo;
  hasVideoAttachments: boolean;
  hasFileAttachments: boolean;
  onCancel: () => void;
  onConfirm: (newSettings: SettingsPreset["settings"], presetId: string) => void;
}

export function ModelSwitchConfirmModal({
  currentModel,
  newModel,
  hasVideoAttachments,
  hasFileAttachments,
  onCancel,
  onConfirm,
}: ModelSwitchConfirmModalProps) {
  const [isSwitching, setIsSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = useCallback(async () => {
    if (isSwitching) return;

    setIsSwitching(true);
    setError(null);

    try {
      // Fetch the default preset for the new model
      const presets = await api.getPresets(newModel.id);
      const defaultPreset = presets.find((p) => p.is_default);

      if (!defaultPreset) {
        throw new Error("No default preset found for this model");
      }

      // Call onConfirm with the new settings and preset ID
      onConfirm(defaultPreset.settings, defaultPreset.id);
    } catch (err) {
      console.error("Failed to switch model:", err);
      setError("Failed to load model settings. Please try again.");
      setIsSwitching(false);
    }
  }, [isSwitching, newModel.id, onConfirm]);

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-[60]"
        onClick={onCancel}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4"
      >
        <div
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-sm"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <IconAlertTriangle className="w-4 h-4 text-accent-amber" />
              <h2 className="text-xs font-semibold uppercase tracking-widest text-text-primary">
                Switch Model
              </h2>
            </div>
            <button
              onClick={onCancel}
              className="p-2 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="px-6 py-5">
            <p className="text-sm text-text-primary mb-4">
              Switch to <span className="text-accent-cyan font-medium">{newModel.display_name}</span>?
            </p>
            <p className="text-xs text-text-muted leading-relaxed">
              Changing models will reset your settings to{" "}
              <span className="text-accent-cyan">{newModel.short_name}</span>'s default preset.
              Your current {currentModel.short_name} settings will not be saved.
            </p>
            {hasVideoAttachments && !newModel.supports_video && (
              <p className="text-xs text-accent-amber mt-3">
                Your video attachments will be removed because {newModel.short_name} does not support video.
              </p>
            )}
            {hasFileAttachments && !newModel.supports_file_upload && (
              <p className="text-xs text-accent-amber mt-3">
                Your file attachments will be removed because {newModel.short_name} does not support file uploads.
              </p>
            )}
            {error && (
              <p className="text-xs text-status-error mt-3">{error}</p>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border flex items-center gap-3">
            <button
              onClick={onCancel}
              disabled={isSwitching}
              className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-border text-text-secondary hover:border-border-bright hover:text-text-primary transition-colors disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isSwitching}
              className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-accent-cyan text-accent-cyan hover:bg-accent-cyan-dim transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
            >
              {isSwitching ? "Switching..." : "Switch Model"}
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
