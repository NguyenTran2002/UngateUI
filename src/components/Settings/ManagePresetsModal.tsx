import { useState, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { IconX, IconEdit, IconTrash, IconCheck, IconCopy } from "../Icons";
import { SettingsPreset, ModelInfo } from "../../types";
import { CopyPresetModal } from "./CopyPresetModal";
import * as api from "../../utils/api";

interface ManagePresetsModalProps {
  presets: SettingsPreset[];
  models: ModelInfo[];
  currentModel: ModelInfo;
  onClose: () => void;
  onPresetsChanged: () => void;
}

interface EditingState {
  id: string;
  name: string;
}

export function ManagePresetsModal({
  presets,
  models,
  currentModel,
  onClose,
  onPresetsChanged,
}: ManagePresetsModalProps) {
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const editInputRef = useRef<HTMLInputElement>(null);

  // Check if there are other models to copy from
  const otherModels = models.filter((m) => m.id !== currentModel.id);
  const canCopyFromOtherModels = otherModels.length > 0;

  // Focus input when editing starts
  useEffect(() => {
    if (editing && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editing?.id]);

  // Handle start editing
  const handleStartEdit = useCallback((preset: SettingsPreset) => {
    setEditing({ id: preset.id, name: preset.name });
    setDeleteConfirm(null);
  }, []);

  // Handle save edit
  const handleSaveEdit = useCallback(async () => {
    if (!editing || isSaving) return;
    const trimmedName = editing.name.trim();
    if (!trimmedName) {
      setEditing(null);
      return;
    }

    setIsSaving(true);
    try {
      await api.updatePreset(editing.id, { name: trimmedName });
      setEditing(null);
      onPresetsChanged();
    } catch (err) {
      console.error("Failed to rename preset:", err);
    } finally {
      setIsSaving(false);
    }
  }, [editing, isSaving, onPresetsChanged]);

  // Handle cancel edit
  const handleCancelEdit = useCallback(() => {
    setEditing(null);
  }, []);

  // Handle delete
  const handleDelete = useCallback(
    async (presetId: string) => {
      if (isDeleting) return;

      setIsDeleting(true);
      try {
        await api.deletePreset(presetId);
        setDeleteConfirm(null);
        onPresetsChanged();
      } catch (err) {
        console.error("Failed to delete preset:", err);
      } finally {
        setIsDeleting(false);
      }
    },
    [isDeleting, onPresetsChanged]
  );

  // Handle key down in edit input
  const handleEditKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleSaveEdit();
      } else if (e.key === "Escape") {
        handleCancelEdit();
      }
    },
    [handleSaveEdit, handleCancelEdit]
  );

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-[60]"
        onClick={onClose}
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
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md max-h-[80vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-text-primary">
              Manage Presets
            </h2>
            <button
              onClick={onClose}
              className="p-2 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            {presets.length === 0 ? (
              <div className="p-6 text-center text-text-muted text-sm">
                No presets found
              </div>
            ) : (
              <div className="divide-y divide-border">
                {presets.map((preset) => (
                  <div
                    key={preset.id}
                    className="px-6 py-3 flex items-center gap-3 group hover:bg-bg-hover/50 transition-colors"
                  >
                    {/* Name / Edit Input */}
                    <div className="flex-1 min-w-0">
                      {editing?.id === preset.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            ref={editInputRef}
                            type="text"
                            value={editing.name}
                            onChange={(e) =>
                              setEditing({ ...editing, name: e.target.value })
                            }
                            onKeyDown={handleEditKeyDown}
                            onBlur={handleSaveEdit}
                            className="input flex-1 py-1 px-2 text-sm"
                            disabled={isSaving}
                          />
                          <button
                            onClick={handleSaveEdit}
                            disabled={isSaving}
                            className="p-1.5 text-accent-cyan hover:bg-accent-cyan-dim transition-colors disabled:opacity-50"
                          >
                            <IconCheck className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-text-primary truncate">
                            {preset.name}
                          </span>
                          {preset.is_default && (
                            <span className="text-xs text-accent-cyan bg-accent-cyan-dim px-1.5 py-0.5 uppercase tracking-wider">
                              Default
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {!editing && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleStartEdit(preset)}
                          className="p-1.5 text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors"
                          title="Rename"
                        >
                          <IconEdit className="w-4 h-4" />
                        </button>
                        {!preset.is_default && (
                          <>
                            {deleteConfirm === preset.id ? (
                              <div className="flex items-center gap-1 ml-2">
                                <button
                                  onClick={() => handleDelete(preset.id)}
                                  disabled={isDeleting}
                                  className="px-2 py-1 text-xs bg-status-error text-white hover:bg-red-600 transition-colors disabled:opacity-50"
                                >
                                  {isDeleting ? "..." : "Delete"}
                                </button>
                                <button
                                  onClick={() => setDeleteConfirm(null)}
                                  className="px-2 py-1 text-xs border border-border hover:bg-bg-hover transition-colors text-text-muted"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setDeleteConfirm(preset.id);
                                  setEditing(null);
                                }}
                                className="p-1.5 text-text-muted hover:text-status-error hover:bg-error-dim transition-colors"
                                title="Delete"
                              >
                                <IconTrash className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border bg-bg-tertiary space-y-3">
            {canCopyFromOtherModels && (
              <button
                onClick={() => setShowCopyModal(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-border hover:border-accent-amber hover:bg-accent-amber/5 transition-colors text-text-secondary hover:text-accent-amber"
              >
                <IconCopy className="w-4 h-4" />
                <span className="text-xs font-medium uppercase tracking-wider">
                  Copy from Different Model
                </span>
              </button>
            )}
            <p className="text-xs text-text-muted text-center">
              The default preset cannot be deleted
            </p>
          </div>
        </div>
      </motion.div>

      {/* Copy Preset Modal */}
      <AnimatePresence>
        {showCopyModal && (
          <CopyPresetModal
            models={models}
            currentModel={currentModel}
            onClose={() => setShowCopyModal(false)}
            onPresetCopied={() => {
              setShowCopyModal(false);
              onPresetsChanged();
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
