import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { IconX, IconChevronRight, IconAlertTriangle, IconCheck } from "../Icons";
import { SettingsPreset, ModelInfo } from "../../types";
import * as api from "../../utils/api";

interface CopyPresetModalProps {
  models: ModelInfo[];
  currentModel: ModelInfo;
  onClose: () => void;
  onPresetCopied: () => void;
}

type Step = "select-model" | "select-preset" | "preview";

export function CopyPresetModal({
  models,
  currentModel,
  onClose,
  onPresetCopied,
}: CopyPresetModalProps) {
  const [step, setStep] = useState<Step>("select-model");
  const [selectedModel, setSelectedModel] = useState<ModelInfo | null>(null);
  const [sourcePresets, setSourcePresets] = useState<SettingsPreset[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<SettingsPreset | null>(null);
  const [presetName, setPresetName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Get other models (exclude current)
  const otherModels = models.filter((m) => m.id !== currentModel.id);

  // Load presets when a model is selected
  useEffect(() => {
    if (selectedModel) {
      setIsLoading(true);
      setError(null);
      api
        .getPresets(selectedModel.id)
        .then((presets) => {
          setSourcePresets(presets);
          setIsLoading(false);
        })
        .catch((err) => {
          console.error("Failed to load presets:", err);
          setError("Failed to load presets");
          setIsLoading(false);
        });
    }
  }, [selectedModel]);

  // Calculate params that will be dropped/added when copying preset to current model
  const getParamChanges = useCallback(() => {
    if (!selectedModel || !selectedPreset) return { dropped: [], added: [] };

    // dropped = params that target (current) model doesn't support
    // These are params in the source preset that will be stripped
    const dropped = currentModel.unsupported_params.filter(
      (param) => !selectedModel.unsupported_params.includes(param)
    );

    // added = params that source model doesn't support but target (current) does
    // These will use target model's default values
    const added = selectedModel.unsupported_params.filter(
      (param) => !currentModel.unsupported_params.includes(param)
    );

    return { dropped, added };
  }, [selectedModel, selectedPreset, currentModel]);

  // Handle model selection
  const handleSelectModel = useCallback((model: ModelInfo) => {
    setSelectedModel(model);
    setSelectedPreset(null);
    setStep("select-preset");
  }, []);

  // Handle preset selection
  const handleSelectPreset = useCallback((preset: SettingsPreset) => {
    setSelectedPreset(preset);
    setPresetName(preset.name);
    setStep("preview");
  }, []);

  // Handle copy
  const handleCopy = useCallback(async () => {
    if (!selectedPreset || isCopying) return;

    const trimmedName = presetName.trim();
    if (!trimmedName) return;

    setIsCopying(true);
    setError(null);

    try {
      await api.copyPreset({
        source_preset_id: selectedPreset.id,
        target_model_id: currentModel.id,
        name: trimmedName !== selectedPreset.name ? trimmedName : undefined,
      });
      onPresetCopied();
    } catch (err) {
      console.error("Failed to copy preset:", err);
      setError("Failed to copy preset");
      setIsCopying(false);
    }
  }, [selectedPreset, presetName, currentModel.id, isCopying, onPresetCopied]);

  // Handle back navigation
  const handleBack = useCallback(() => {
    if (step === "preview") {
      setStep("select-preset");
      setSelectedPreset(null);
    } else if (step === "select-preset") {
      setStep("select-model");
      setSelectedModel(null);
      setSourcePresets([]);
    }
  }, [step]);

  // Get step title
  const getStepTitle = () => {
    switch (step) {
      case "select-model":
        return "Select Source Model";
      case "select-preset":
        return `Select Preset from ${selectedModel?.short_name}`;
      case "preview":
        return "Preview & Copy";
    }
  };

  const { dropped, added } = getParamChanges();
  const hasParamChanges = dropped.length > 0 || added.length > 0;

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/70 z-[70]"
        onClick={onClose}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4"
      >
        <div
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-lg max-h-[85vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-3">
              {step !== "select-model" && (
                <button
                  onClick={handleBack}
                  className="p-1.5 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary"
                >
                  <IconChevronRight className="w-4 h-4 rotate-180" />
                </button>
              )}
              <h2 className="text-xs font-semibold uppercase tracking-widest text-text-primary">
                {getStepTitle()}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary"
            >
              <IconX className="w-4 h-4" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <AnimatePresence mode="wait">
              {/* Step 1: Select Model */}
              {step === "select-model" && (
                <motion.div
                  key="select-model"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.15 }}
                  className="p-4"
                >
                  <p className="text-sm text-text-muted mb-4">
                    Choose a model to copy presets from. The preset will be adapted for{" "}
                    <span className="text-accent-cyan">{currentModel.short_name}</span>.
                  </p>
                  <div className="space-y-2">
                    {otherModels.map((model) => (
                      <button
                        key={model.id}
                        onClick={() => handleSelectModel(model)}
                        className="w-full flex items-center justify-between px-4 py-3 border border-border hover:border-accent-cyan hover:bg-accent-cyan-dim transition-colors group"
                      >
                        <div className="text-left">
                          <div className="text-sm text-text-primary group-hover:text-accent-cyan transition-colors">
                            {model.display_name}
                          </div>
                          <div className="text-xs text-text-muted">
                            {model.provider_display}
                          </div>
                        </div>
                        <IconChevronRight className="w-4 h-4 text-text-muted group-hover:text-accent-cyan transition-colors" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Step 2: Select Preset */}
              {step === "select-preset" && (
                <motion.div
                  key="select-preset"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.15 }}
                  className="p-4"
                >
                  {isLoading ? (
                    <div className="py-8 text-center text-text-muted text-sm">
                      Loading presets...
                    </div>
                  ) : error ? (
                    <div className="py-8 text-center text-status-error text-sm">
                      {error}
                    </div>
                  ) : sourcePresets.length === 0 ? (
                    <div className="py-8 text-center text-text-muted text-sm">
                      No presets found for {selectedModel?.short_name}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {sourcePresets.map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => handleSelectPreset(preset)}
                          className="w-full flex items-center justify-between px-4 py-3 border border-border hover:border-accent-cyan hover:bg-accent-cyan-dim transition-colors group"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-text-primary group-hover:text-accent-cyan transition-colors">
                              {preset.name}
                            </span>
                            {preset.is_default && (
                              <span className="text-xs text-accent-cyan bg-accent-cyan-dim px-1.5 py-0.5 uppercase tracking-wider">
                                Default
                              </span>
                            )}
                          </div>
                          <IconChevronRight className="w-4 h-4 text-text-muted group-hover:text-accent-cyan transition-colors" />
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}

              {/* Step 3: Preview */}
              {step === "preview" && selectedPreset && (
                <motion.div
                  key="preview"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.15 }}
                  className="p-4 space-y-4"
                >
                  {/* Preset Name Input */}
                  <div>
                    <label className="label block mb-2">Preset Name</label>
                    <input
                      type="text"
                      value={presetName}
                      onChange={(e) => setPresetName(e.target.value)}
                      className="input w-full py-2 text-sm"
                      placeholder="Enter preset name..."
                    />
                  </div>

                  {/* Parameter Changes Warning */}
                  {hasParamChanges && (
                    <div className="border border-accent-amber/30 bg-accent-amber/5 p-4">
                      <div className="flex items-start gap-3">
                        <IconAlertTriangle className="w-5 h-5 text-accent-amber flex-shrink-0 mt-0.5" />
                        <div className="space-y-2">
                          <p className="text-sm text-text-primary font-medium">
                            Parameter Adjustments
                          </p>
                          {dropped.length > 0 && (
                            <p className="text-xs text-text-muted">
                              <span className="text-accent-amber">Will be removed:</span>{" "}
                              {dropped.join(", ")} — not supported by {currentModel.short_name}
                            </p>
                          )}
                          {added.length > 0 && (
                            <p className="text-xs text-text-muted">
                              <span className="text-accent-cyan">Will use defaults:</span>{" "}
                              {added.join(", ")} — not in source preset
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Settings Preview */}
                  <div>
                    <label className="label block mb-2">Settings Preview</label>
                    <div className="bg-bg-tertiary border border-border p-3 space-y-1.5 text-xs font-mono max-h-48 overflow-y-auto">
                      <div className="flex justify-between">
                        <span className="text-text-muted">Temperature</span>
                        <span className="text-text-primary">{selectedPreset.settings.temperature}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">Top P</span>
                        <span className="text-text-primary">{selectedPreset.settings.top_p}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">Top K</span>
                        <span className="text-text-primary">{selectedPreset.settings.top_k}</span>
                      </div>
                      {!currentModel.unsupported_params.includes("min_p") && (
                        <div className={`flex justify-between ${dropped.includes("min_p") ? "opacity-50 line-through" : ""}`}>
                          <span className="text-text-muted">Min P</span>
                          <span className="text-text-primary">{selectedPreset.settings.min_p}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-text-muted">Max Tokens</span>
                        <span className="text-text-primary">{selectedPreset.settings.max_tokens ?? "Unset"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">Presence Penalty</span>
                        <span className="text-text-primary">{selectedPreset.settings.presence_penalty}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">Frequency Penalty</span>
                        <span className="text-text-primary">{selectedPreset.settings.frequency_penalty}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-text-muted">Repetition Penalty</span>
                        <span className="text-text-primary">{selectedPreset.settings.repetition_penalty}</span>
                      </div>
                    </div>
                  </div>

                  {/* Error */}
                  {error && (
                    <p className="text-sm text-status-error">{error}</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          {step === "preview" && (
            <div className="px-6 py-4 border-t border-border flex items-center gap-3">
              <button
                onClick={onClose}
                className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-border text-text-secondary hover:border-border-bright hover:text-text-primary transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCopy}
                disabled={!presetName.trim() || isCopying}
                className="flex-1 flex items-center justify-center gap-2 py-2 text-xs font-medium uppercase tracking-wider border border-accent-cyan text-accent-cyan hover:bg-accent-cyan-dim transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              >
                {isCopying ? (
                  "Copying..."
                ) : (
                  <>
                    <IconCheck className="w-3.5 h-3.5" />
                    Copy Preset
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </>
  );
}
