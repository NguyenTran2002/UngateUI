import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useApp } from "../../contexts/AppContext";
import { IconX, IconChevronDown, IconSliders } from "../Icons";
import { SliderInput } from "./SliderInput";
import { TagInput } from "./TagInput";
import { ManagePresetsModal } from "./ManagePresetsModal";
import { SettingsPreset } from "../../types";
import * as api from "../../utils/api";

interface SettingsDrawerProps {
  onClose: () => void;
}

type SaveMode = "idle" | "save_as_new";

export function SettingsDrawer({ onClose }: SettingsDrawerProps) {
  const { settings, updateSettings, currentConversation, updateConversation, pendingPresetId, setPendingPresetId, models, getModelInfo, presets, loadPresets, isSettingsDirty } = useApp();

  // Get current model info for checking unsupported params
  const currentModel = getModelInfo(settings.model_id);

  // Helper to check if a parameter is unsupported by current model
  const isParamDisabled = useCallback(
    (paramName: string) => currentModel.unsupported_params.includes(paramName),
    [currentModel.unsupported_params]
  );

  // Helper to get disabled tooltip
  const getDisabledTooltip = useCallback(
    (paramName: string) =>
      isParamDisabled(paramName)
        ? `Not supported by ${currentModel.short_name}`
        : undefined,
    [isParamDisabled, currentModel.short_name]
  );

  // GPT 5.4 (Responses API): temperature/top_p only work with reasoning_effort="none"
  const isSamplingLocked = currentModel.uses_responses_api
    && settings.reasoning_effort !== "none";

  // Local UI state
  const [presetName, setPresetName] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [loadAnimation, setLoadAnimation] = useState(false);
  const [saveMode, setSaveMode] = useState<SaveMode>("idle");

  const dropdownRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Get preset_id from current conversation, or use pendingPresetId for new conversations
  const defaultPreset = presets.find((p) => p.is_default);
  const conversationPresetId = currentConversation
    ? currentConversation.preset_id
    : (pendingPresetId ?? defaultPreset?.id ?? null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Find the selected preset
  const selectedPreset = presets.find((p) => p.id === conversationPresetId);

  // Check if preset was deleted (preset_id exists but not in presets list)
  const isDeletedPreset = conversationPresetId !== null && !selectedPreset;

  // Get preset settings for comparison (null if no preset or deleted)
  const presetSettings = selectedPreset?.settings ?? null;

  // Use isDirty from context (computed there for Header to use too)
  const isDirty = isSettingsDirty;

  // Is this the default preset?
  const isDefaultPreset = selectedPreset?.is_default ?? false;

  // Display name for dropdown
  const getDisplayName = () => {
    if (isDeletedPreset) {
      return "Deleted Preset *";
    }
    if (selectedPreset) {
      return `${selectedPreset.name}${isDirty ? " *" : ""}`;
    }
    return "Select Preset";
  };

  // Handle preset selection
  const handleSelectPreset = useCallback(
    async (preset: SettingsPreset) => {
      setIsDropdownOpen(false);
      setSaveMode("idle");
      setPresetName("");

      // Trigger load animation
      setLoadAnimation(true);
      setTimeout(() => setLoadAnimation(false), 500);

      // Update conversation with new preset_id and settings
      if (currentConversation) {
        await updateConversation({
          preset_id: preset.id,
          settings: preset.settings,
        });
      } else {
        // For new conversation (not yet created), update local settings and track preset
        updateSettings(preset.settings);
        setPendingPresetId(preset.id);
      }
    },
    [currentConversation, updateConversation, updateSettings, setPendingPresetId]
  );

  // Handle "Save" - update existing preset
  const handleSavePreset = useCallback(async () => {
    if (!conversationPresetId || isSaving || isDefaultPreset || isDeletedPreset) return;

    setIsSaving(true);
    try {
      await api.updatePreset(conversationPresetId, {
        settings: settings,
      });
      // Refresh presets from context
      await loadPresets();
    } catch (err) {
      console.error("Failed to save preset:", err);
    } finally {
      setIsSaving(false);
    }
  }, [conversationPresetId, settings, isSaving, isDefaultPreset, isDeletedPreset, loadPresets]);

  // Handle "Save As New" button click - enter save-as-new mode
  const handleSaveAsNewClick = useCallback(() => {
    setSaveMode("save_as_new");
    setPresetName("");
    // Focus input after state update
    setTimeout(() => nameInputRef.current?.focus(), 0);
  }, []);

  // Handle cancel save-as-new mode
  const handleCancelSaveAsNew = useCallback(() => {
    setSaveMode("idle");
    setPresetName("");
  }, []);

  // Handle create new preset (from save-as-new mode)
  const handleCreatePreset = useCallback(async () => {
    const trimmedName = presetName.trim();
    if (!trimmedName || isSaving) return;

    setIsSaving(true);
    try {
      const newPreset = await api.createPreset({
        name: trimmedName,
        model_id: settings.model_id,
        settings: settings,
      });

      // Update conversation to use the new preset
      if (currentConversation) {
        await updateConversation({
          preset_id: newPreset.id,
        });
      } else {
        // For new conversation, track the preset ID
        setPendingPresetId(newPreset.id);
      }

      // Refresh presets from context
      await loadPresets();

      setPresetName("");
      setSaveMode("idle");
    } catch (err) {
      console.error("Failed to create preset:", err);
    } finally {
      setIsSaving(false);
    }
  }, [presetName, settings, isSaving, currentConversation, updateConversation, setPendingPresetId, loadPresets]);

  // Handle discard changes - revert to preset settings
  const handleDiscardChanges = useCallback(() => {
    if (!presetSettings) return;

    // Trigger load animation
    setLoadAnimation(true);
    setTimeout(() => setLoadAnimation(false), 500);

    // Revert to preset settings
    updateSettings(presetSettings);
  }, [presetSettings, updateSettings]);

  // Refresh presets after manage modal changes
  const handlePresetsChanged = useCallback(() => {
    loadPresets();
  }, [loadPresets]);

  const handleSystemPromptChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      updateSettings({ system_prompt: e.target.value });
    },
    [updateSettings]
  );

  const handleIncludeDateChange = useCallback(
    (checked: boolean) => {
      updateSettings({ include_current_date: checked });
    },
    [updateSettings]
  );

  // Format current date and time for display (e.g., "Wednesday, February 5, 2026 at 2:35 PM")
  const formattedCurrentDate = useMemo(() => {
    const now = new Date();
    const date = now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
    const time = now.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
    // Prefer IANA zone name; fall back to numeric offset (matches getUserTimezone in api.ts).
    let tz: string | null = null;
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    } catch {
      tz = null;
    }
    if (!tz) {
      const offsetMin = now.getTimezoneOffset();
      const sign = offsetMin <= 0 ? "+" : "-";
      const abs = Math.abs(offsetMin);
      const hh = String(Math.floor(abs / 60)).padStart(2, "0");
      const mm = String(abs % 60).padStart(2, "0");
      tz = `UTC${sign}${hh}:${mm}`;
    }
    return `${date} at ${time} (${tz})`;
  }, []);

  const handleMaxTokensChange = useCallback(
    (value: number | null) => {
      updateSettings({ max_tokens: value });
    },
    [updateSettings]
  );

  const handleStopSequencesChange = useCallback(
    (sequences: string[]) => {
      updateSettings({ stop: sequences });
    },
    [updateSettings]
  );

  // Show save buttons when dirty (has preset selected) or deleted preset
  const showSaveButtons = (conversationPresetId && isDirty && saveMode === "idle") ||
                          (isDeletedPreset && saveMode === "idle");

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />

      {/* Drawer */}
      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 300 }}
        className="fixed right-0 top-0 bottom-0 w-full sm:w-[350px] lg:w-drawer bg-bg-secondary border-l border-border z-50 flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-text-primary">
            Conversation Settings
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>

        {/* Preset Controls */}
        <div className="px-4 sm:px-6 py-4 border-b border-border space-y-3">
          {/* Manage Presets Button - Prominent */}
          <button
            onClick={() => setIsManageModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 border border-border hover:border-accent-cyan hover:bg-accent-cyan-dim transition-colors text-text-secondary hover:text-accent-cyan"
          >
            <IconSliders className="w-4 h-4" />
            <span className="text-xs font-medium uppercase tracking-wider">Manage Presets</span>
          </button>

          {/* Preset Dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-full flex items-center justify-between px-3 py-2 bg-bg-primary border border-border hover:border-border-bright transition-colors text-sm"
            >
              <span className={`truncate ${isDirty || isDeletedPreset ? "text-accent-amber" : "text-text-primary"}`}>
                {getDisplayName()}
              </span>
              <IconChevronDown
                className={`w-4 h-4 text-text-muted transition-transform ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Dropdown Menu */}
            <AnimatePresence>
              {isDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.1 }}
                  className="absolute top-full left-0 right-0 mt-1 bg-bg-primary border border-border shadow-lg z-10 max-h-48 overflow-y-auto"
                >
                  {presets.map((preset) => (
                    <button
                      key={preset.id}
                      onClick={() => handleSelectPreset(preset)}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-bg-hover transition-colors flex items-center justify-between ${
                        preset.id === conversationPresetId
                          ? "bg-accent-cyan-dim text-accent-cyan"
                          : "text-text-primary"
                      }`}
                    >
                      <span className="truncate">{preset.name}</span>
                      {preset.is_default && (
                        <span className="text-xs text-text-muted ml-2">(default)</span>
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Save Actions - Show when preset is selected AND dirty, or deleted preset */}
          <AnimatePresence mode="wait">
            {showSaveButtons && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-2"
              >
                <button
                  onClick={handleSavePreset}
                  disabled={isSaving || isDefaultPreset || isDeletedPreset}
                  className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-accent-cyan text-accent-cyan hover:bg-accent-cyan-dim transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                  title={
                    isDefaultPreset
                      ? "Cannot modify default preset"
                      : isDeletedPreset
                        ? "Preset was deleted"
                        : "Save changes to preset"
                  }
                >
                  {isSaving ? "Saving..." : "Save"}
                </button>
                <button
                  onClick={handleSaveAsNewClick}
                  disabled={isSaving}
                  className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-border text-text-secondary hover:border-border-bright hover:text-text-primary transition-colors disabled:opacity-40"
                >
                  Save As New
                </button>
              </motion.div>
            )}

            {/* Save As New Mode - Name Input */}
            {saveMode === "save_as_new" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.15 }}
                className="space-y-2"
              >
                <input
                  ref={nameInputRef}
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCreatePreset();
                    if (e.key === "Escape") handleCancelSaveAsNew();
                  }}
                  placeholder="Enter preset name..."
                  className="input w-full py-2 text-sm"
                  disabled={isSaving}
                />
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCancelSaveAsNew}
                    disabled={isSaving}
                    className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-border text-text-secondary hover:border-border-bright hover:text-text-primary transition-colors disabled:opacity-40"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreatePreset}
                    disabled={!presetName.trim() || isSaving}
                    className="flex-1 py-2 text-xs font-medium uppercase tracking-wider border border-accent-cyan text-accent-cyan hover:bg-accent-cyan-dim transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Content */}
        <motion.div
          ref={contentRef}
          className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-5 sm:space-y-6"
          animate={{
            boxShadow: loadAnimation
              ? [
                  "inset 0 0 0 1px transparent",
                  "inset 0 0 0 1px var(--accent-cyan)",
                  "inset 0 0 0 1px transparent",
                ]
              : "inset 0 0 0 1px transparent",
          }}
          transition={{ duration: 0.5 }}
        >
          {/* System Prompt */}
          <section>
            <label className="label block mb-2">System Prompt</label>
            <textarea
              value={settings.system_prompt}
              onChange={handleSystemPromptChange}
              placeholder="Enter system instructions..."
              className="input w-full h-48 sm:h-64 resize-none font-mono text-xs"
            />
            {/* Include Current Date Toggle */}
            <label className="flex items-center gap-3 mt-3 cursor-pointer group">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={settings.include_current_date}
                  onChange={(e) => handleIncludeDateChange(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-bg-primary border border-border rounded-full peer-checked:bg-accent-cyan-dim peer-checked:border-accent-cyan transition-colors" />
                <div className="absolute left-0.5 top-0.5 w-4 h-4 bg-text-muted rounded-full transition-all peer-checked:translate-x-4 peer-checked:bg-accent-cyan" />
              </div>
              <span className="text-xs text-text-secondary group-hover:text-text-primary transition-colors">
                Include current date:{" "}
                <span className={settings.include_current_date ? "text-accent-cyan" : "text-text-muted"}>
                  {formattedCurrentDate}
                </span>
              </span>
            </label>
          </section>

          {/* Reasoning Toggle - Only for models with on/off-only thinking (K2.6) */}
          {currentModel.supports_reasoning_toggle && (
            <section>
              <label className="label block mb-3">Reasoning</label>
              <div className="flex gap-1 p-1 bg-bg-primary border border-border rounded">
                {[
                  { val: true, label: "ON" },
                  { val: false, label: "OFF" },
                ].map(({ val, label }) => {
                  const active = (settings.reasoning_enabled ?? true) === val;
                  return (
                    <button
                      key={label}
                      onClick={() => updateSettings({ reasoning_enabled: val })}
                      className={`flex-1 py-1.5 text-xs font-medium uppercase tracking-wider rounded transition-colors ${
                        active
                          ? "bg-accent-cyan-dim text-accent-cyan border border-accent-cyan/30"
                          : "text-text-muted hover:text-text-secondary border border-transparent"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Reasoning Effort - Only for models that support it */}
          {currentModel.supports_reasoning_effort && (
            <section>
              <label className="label block mb-3">Reasoning Effort</label>
              <div className="flex gap-1 p-1 bg-bg-primary border border-border rounded">
                {(currentModel.uses_responses_api
                  ? (["none", "low", "medium", "high", "xhigh"] as const)
                  : (["low", "medium", "high"] as const)
                ).map((level) => (
                  <button
                    key={level}
                    onClick={() => updateSettings({ reasoning_effort: level })}
                    className={`flex-1 py-1.5 text-xs font-medium uppercase tracking-wider rounded transition-colors ${
                      settings.reasoning_effort === level
                        ? "bg-accent-cyan-dim text-accent-cyan border border-accent-cyan/30"
                        : "text-text-muted hover:text-text-secondary border border-transparent"
                    }`}
                  >
                    {level === "xhigh" ? "X-HIGH" : level}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Sampling Parameters */}
          <section>
            <h3 className="label mb-4">Sampling</h3>
            <div className="space-y-4">
              <SliderInput
                label="Temperature"
                value={settings.temperature}
                min={0}
                max={2}
                step={0.01}
                onChange={(v) => updateSettings({ temperature: v })}
                animateValue={loadAnimation}
                disabled={isSamplingLocked || isParamDisabled("temperature")}
                disabledTooltip={isSamplingLocked
                  ? "Disabled when reasoning is active"
                  : getDisabledTooltip("temperature")}
              />
              <SliderInput
                label="Top P"
                value={settings.top_p}
                min={0}
                max={1}
                step={0.01}
                onChange={(v) => updateSettings({ top_p: v })}
                animateValue={loadAnimation}
                disabled={isSamplingLocked || isParamDisabled("top_p")}
                disabledTooltip={isSamplingLocked
                  ? "Disabled when reasoning is active"
                  : getDisabledTooltip("top_p")}
              />
              <SliderInput
                label="Top K"
                value={settings.top_k}
                min={0}
                max={999}
                step={1}
                onChange={(v) => updateSettings({ top_k: v })}
                animateValue={loadAnimation}
                disabled={isParamDisabled("top_k")}
                disabledTooltip={getDisabledTooltip("top_k")}
              />
              <SliderInput
                label="Min P"
                value={settings.min_p}
                min={0}
                max={1}
                step={0.01}
                onChange={(v) => updateSettings({ min_p: v })}
                animateValue={loadAnimation}
                disabled={isParamDisabled("min_p")}
                disabledTooltip={getDisabledTooltip("min_p")}
              />
            </div>
          </section>

          {/* Output */}
          <section>
            <h3 className="label mb-4">Output</h3>
            <div className="flex items-center gap-4">
              <label className="text-xs text-text-secondary flex-shrink-0 w-24">
                Max Tokens
              </label>
              <div className="flex items-center gap-3 flex-1">
                <input
                  type="number"
                  value={settings.max_tokens ?? ""}
                  onChange={(e) =>
                    handleMaxTokensChange(
                      e.target.value ? parseInt(e.target.value) : null
                    )
                  }
                  placeholder="Unset"
                  disabled={settings.max_tokens === null}
                  className="input flex-1 text-xs py-2"
                />
                <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.max_tokens === null}
                    onChange={(e) =>
                      handleMaxTokensChange(e.target.checked ? null : 4096)
                    }
                    className="accent-accent-cyan"
                  />
                  Unset
                </label>
              </div>
            </div>
          </section>

          {/* Penalties */}
          <section>
            <h3 className="label mb-4">Penalties</h3>
            <div className="space-y-4">
              <SliderInput
                label="Presence"
                value={settings.presence_penalty}
                min={-2}
                max={2}
                step={0.01}
                onChange={(v) => updateSettings({ presence_penalty: v })}
                animateValue={loadAnimation}
                disabled={isParamDisabled("presence_penalty")}
                disabledTooltip={getDisabledTooltip("presence_penalty")}
              />
              <SliderInput
                label="Frequency"
                value={settings.frequency_penalty}
                min={-2}
                max={2}
                step={0.01}
                onChange={(v) => updateSettings({ frequency_penalty: v })}
                animateValue={loadAnimation}
                disabled={isParamDisabled("frequency_penalty")}
                disabledTooltip={getDisabledTooltip("frequency_penalty")}
              />
              <SliderInput
                label="Repetition"
                value={settings.repetition_penalty}
                min={0.01}
                max={5}
                step={0.01}
                onChange={(v) => updateSettings({ repetition_penalty: v })}
                animateValue={loadAnimation}
                disabled={isParamDisabled("repetition_penalty")}
                disabledTooltip={getDisabledTooltip("repetition_penalty")}
              />
            </div>
          </section>

          {/* Stop Sequences */}
          <section>
            <h3 className="label mb-4">Stop Sequences</h3>
            {isParamDisabled("stop") ? (
              <p className="text-xs text-text-muted">Not supported by {currentModel.short_name}</p>
            ) : (
              <TagInput
                tags={settings.stop}
                onChange={handleStopSequencesChange}
                placeholder="Add stop sequence..."
                maxTags={16}
              />
            )}
          </section>
        </motion.div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-4 border-t border-border">
          <button
            onClick={handleDiscardChanges}
            disabled={!isDirty || isDeletedPreset}
            className="btn w-full disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Discard Changes
          </button>
        </div>
      </motion.aside>

      {/* Manage Presets Modal */}
      <AnimatePresence>
        {isManageModalOpen && (
          <ManagePresetsModal
            presets={presets}
            models={models}
            currentModel={currentModel}
            onClose={() => setIsManageModalOpen(false)}
            onPresetsChanged={handlePresetsChanged}
          />
        )}
      </AnimatePresence>
    </>
  );
}
