import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
  ReactNode,
} from "react";
import {
  BuildConversationMessage,
  Conversation,
  ConversationSummary,
  ConversationSettings,
  Folder,
  Message,
  ImageAttachment,
  ConversationStats,
  ErrorEvent,
  MediaErrorState,
  ModelInfo,
  SettingsPreset,
  DEFAULT_SETTINGS,
  FALLBACK_MODEL,
  DEFAULT_MODEL_ID,
  normalizeSearchQuery,
  SearchMode,
} from "../types";
import * as api from "../utils/api";
import { BoundaryState } from "../utils/turnComputation";

// Delete modal state type
interface DeleteModalState {
  type: "conversation" | "folder" | "message_pair" | "message";
  id: string;
  name?: string;
  itemCount?: number;
  messageIndex?: number;
}

// Search mode for regeneration (separate from SearchMode for the input-area toggle).
type RegenerateSearchMode = 'none' | 'reuse' | 'fresh';

// App context type
interface AppContextType {
  // Models
  models: ModelInfo[];
  defaultModelId: string;
  getModelInfo: (modelId: string) => ModelInfo;

  // Conversations
  conversations: ConversationSummary[];
  currentConversation: Conversation | null;
  isNewConversation: boolean;
  loadConversations: (includeHidden?: boolean) => Promise<void>;
  loadFoldersAndConversations: (includeHidden?: boolean) => Promise<void>;
  selectConversation: (id: string) => Promise<void>;
  createConversation: () => void;
  updateConversation: (updates: Partial<Conversation>) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  duplicateConversation: (id: string) => Promise<void>;
  compactAndFork: (id: string, tailMessageCount: number, instructions?: string, headMessageCount?: number, nudgeReasoning?: boolean) => Promise<void>;

  // Compaction retry state (for reasoning warning flow)
  lastCompactionParams: { sourceId: string; forkId: string; tailMessageCount: number; headMessageCount: number; instructions?: string } | null;
  pendingCompaction: { sourceConversationId: string; tailMessageCount: number; headMessageCount: number; instructions?: string; autoStart: boolean; nudgeReasoning?: boolean } | null;
  setPendingCompaction: (p: { sourceConversationId: string; tailMessageCount: number; headMessageCount: number; instructions?: string; autoStart: boolean; nudgeReasoning?: boolean } | null) => void;
  clearLastCompactionParams: () => void;

  // Folders
  folders: Folder[];
  loadFolders: (includeHidden?: boolean) => Promise<void>;
  createFolder: (name: string) => Promise<Folder>;
  updateFolder: (id: string, name: string) => Promise<void>;
  deleteFolder: (id: string) => Promise<void>;
  toggleFolderHidden: (id: string, isHidden: boolean, removeFromList?: boolean) => Promise<void>;
  toggleFolderStarred: (id: string, isStarred: boolean) => Promise<void>;
  moveConversationToFolder: (
    conversationId: string,
    folderId: string | null
  ) => Promise<void>;
  toggleConversationHidden: (id: string, isHidden: boolean, removeFromList?: boolean) => Promise<void>;
  toggleConversationStarred: (id: string, isStarred: boolean) => Promise<void>;

  // Messages
  messages: Message[];
  streamingContent: string;
  streamingReasoning: string;
  isStreaming: boolean;
  isReasoning: boolean;
  isSearching: boolean;
  searchStatus: 'generating_queries' | 'fetching_results' | null;
  searchQueryCount: number | null;
  error: ErrorEvent | null;
  pendingMessage: string;
  pendingAttachments: ImageAttachment[];
  sendMessage: (content: string, searchMode?: SearchMode, images?: ImageAttachment[]) => Promise<void>;
  stopGeneration: () => void;
  editMessage: (index: number, newContent: string, images?: ImageAttachment[], searchMode?: SearchMode) => Promise<void>;
  editAssistantMessage: (index: number, newContent: string) => Promise<void>;
  saveUserMessageOnly: (index: number, newContent: string, images?: ImageAttachment[]) => Promise<void>;
  deleteMessagePair: () => Promise<void>;
  deleteSingleMessage: (index: number) => Promise<void>;
  toggleBookmark: (index: number) => Promise<void>;
  regenerateResponse: (searchMode?: RegenerateSearchMode) => Promise<void>;
  clearError: () => void;
  clearPendingMessage: () => void;

  // Settings
  settings: ConversationSettings;
  updateSettings: (updates: Partial<ConversationSettings>) => void;
  resetSettings: () => void;
  pendingPresetId: string | null;
  setPendingPresetId: (id: string | null) => void;

  // Presets
  presets: SettingsPreset[];
  loadPresets: () => Promise<void>;

  // UI state
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  deleteModal: DeleteModalState | null;
  setDeleteModal: (modal: DeleteModalState | null) => void;
  mediaError: MediaErrorState | null;
  setMediaError: (error: MediaErrorState | null) => void;
  bookmarkModalOpen: boolean;
  setBookmarkModalOpen: (open: boolean) => void;
  hasVideoAttachments: boolean;
  setHasVideoAttachments: (has: boolean) => void;
  hasFileAttachments: boolean;
  setHasFileAttachments: (has: boolean) => void;
  isSettingsDirty: boolean;

  // Stats
  conversationStats: ConversationStats | null;

  // Streaming conversation tracking (for background streaming)
  streamingConversationId: string | null;

  // Builder mode
  isBuilderMode: boolean;
  setIsBuilderMode: React.Dispatch<React.SetStateAction<boolean>>;
  builderMessages: BuildConversationMessage[];
  setBuilderMessages: React.Dispatch<React.SetStateAction<BuildConversationMessage[]>>;
  finishBuilding: () => Promise<void>;
  exitBuilderMode: () => void;
  builderDiscardModal: { action: () => void } | null;
  setBuilderDiscardModal: React.Dispatch<React.SetStateAction<{ action: () => void } | null>>;

  // Boundary selection mode (for compact-and-fork visual selection)
  isBoundarySelectionMode: boolean;
  boundarySelection: BoundaryState;
  setBoundarySelection: React.Dispatch<React.SetStateAction<BoundaryState>>;
  enterBoundarySelection: () => void;
  exitBoundarySelection: (cancelled?: boolean) => void;
}

// Helper to deep compare settings
function settingsEqual(a: ConversationSettings, b: ConversationSettings): boolean {
  return (
    a.model_id === b.model_id &&
    a.system_prompt === b.system_prompt &&
    a.include_current_date === b.include_current_date &&
    a.temperature === b.temperature &&
    a.top_p === b.top_p &&
    a.top_k === b.top_k &&
    a.min_p === b.min_p &&
    a.max_tokens === b.max_tokens &&
    a.presence_penalty === b.presence_penalty &&
    a.frequency_penalty === b.frequency_penalty &&
    a.repetition_penalty === b.repetition_penalty &&
    a.reasoning_effort === b.reasoning_effort &&
    a.reasoning_enabled === b.reasoning_enabled &&
    JSON.stringify(a.stop) === JSON.stringify(b.stop)
  );
}

const AppContext = createContext<AppContextType | null>(null);

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}

export function AppProvider({ children }: { children: ReactNode }) {
  // Models state
  const [models, setModels] = useState<ModelInfo[]>([FALLBACK_MODEL]);
  const [defaultModelId, setDefaultModelId] = useState(DEFAULT_MODEL_ID);

  // Conversations state
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [currentConversation, setCurrentConversation] =
    useState<Conversation | null>(null);
  const [isNewConversation, setIsNewConversation] = useState(true);

  // Folders state
  const [folders, setFolders] = useState<Folder[]>([]);

  // Messages state
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamingContent, setStreamingContent] = useState("");
  const [streamingReasoning, setStreamingReasoning] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isReasoning, setIsReasoning] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState<'generating_queries' | 'fetching_results' | null>(null);
  const [searchQueryCount, setSearchQueryCount] = useState<number | null>(null);
  const [error, setError] = useState<ErrorEvent | null>(null);

  // Settings state
  const [settings, setSettings] =
    useState<ConversationSettings>(DEFAULT_SETTINGS);
  const [pendingPresetId, setPendingPresetId] = useState<string | null>(null);

  // UI state
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const [deleteModal, setDeleteModal] = useState<DeleteModalState | null>(null);
  const [mediaError, setMediaError] = useState<MediaErrorState | null>(null);
  const [bookmarkModalOpen, setBookmarkModalOpen] = useState(false);
  const [hasVideoAttachments, setHasVideoAttachments] = useState(false);
  const [hasFileAttachments, setHasFileAttachments] = useState(false);

  // Compaction retry state (for reasoning warning flow)
  const [lastCompactionParams, setLastCompactionParams] = useState<{
    sourceId: string; forkId: string; tailMessageCount: number; headMessageCount: number; instructions?: string;
  } | null>(null);
  const [pendingCompaction, setPendingCompaction] = useState<{
    sourceConversationId: string; tailMessageCount: number; headMessageCount: number; instructions?: string; autoStart: boolean; nudgeReasoning?: boolean;
  } | null>(null);
  const clearLastCompactionParams = useCallback(() => setLastCompactionParams(null), []);

  // Builder mode state
  const [isBuilderMode, setIsBuilderMode] = useState(false);
  const [builderMessages, setBuilderMessages] = useState<BuildConversationMessage[]>([]);
  const [builderDiscardModal, setBuilderDiscardModal] = useState<{ action: () => void } | null>(null);

  // Boundary selection mode state (for compact-and-fork visual selection)
  const [isBoundarySelectionMode, setIsBoundarySelectionMode] = useState(false);
  const [boundarySelection, setBoundarySelection] = useState<BoundaryState>({ headBoundary: null, tailBoundary: null });

  const enterBoundarySelection = useCallback(() => {
    setBoundarySelection({ headBoundary: null, tailBoundary: null });
    setIsBoundarySelectionMode(true);
  }, []);

  const exitBoundarySelection = useCallback((cancelled?: boolean) => {
    setIsBoundarySelectionMode(false);
    if (cancelled) {
      setBoundarySelection({ headBoundary: null, tailBoundary: null });
    }
  }, []);

  // Presets state
  const [presets, setPresets] = useState<SettingsPreset[]>([]);

  // Stats
  const [conversationStats, setConversationStats] =
    useState<ConversationStats | null>(null);

  // Ref to track the current conversation ID during streaming
  const streamingConversationIdRef = useRef<string | null>(null);

  // State for streaming conversation ID (for UI reactivity - sidebar indicator, conditional rendering)
  const [streamingConversationId, setStreamingConversationId] = useState<string | null>(null);

  // Store streaming conversation state when user switches away
  // This allows restoring the full state (including pending user message) when switching back
  const streamingConversationDataRef = useRef<{
    conversation: Conversation | null;
    messages: Message[];
    settings: ConversationSettings;
    stats: ConversationStats | null;
    isNew: boolean;
  } | null>(null);

  // Ref for AbortController to cancel streaming requests
  const abortControllerRef = useRef<AbortController | null>(null);

  // Ref to prevent concurrent regenerate operations (race condition fix)
  const isRegeneratingRef = useRef<boolean>(false);

  // Ref to track current conversation ID (for callbacks to check if still viewing same conversation)
  const currentConversationIdRef = useRef<string | null>(null);

  // State for pending message (to repopulate input after stop)
  const [pendingMessage, setPendingMessage] = useState("");
  const [pendingAttachments, setPendingAttachments] = useState<ImageAttachment[]>([]);

  // Keep currentConversationIdRef in sync with currentConversation
  // This is used by streaming callbacks to check if user is still viewing the same conversation
  useEffect(() => {
    currentConversationIdRef.current = currentConversation?.id || null;
  }, [currentConversation?.id]);

  // Load models from API
  const loadModels = useCallback(async () => {
    try {
      const data = await api.getModels();
      setModels(data.models);
      setDefaultModelId(data.default_model_id);
    } catch (err) {
      console.error("Failed to load models:", err);
      // Keep fallback model on error
    }
  }, []);

  // Get model info by ID (with fallback)
  const getModelInfo = useCallback(
    (modelId: string): ModelInfo => {
      return models.find((m) => m.id === modelId) || FALLBACK_MODEL;
    },
    [models]
  );

  // Load conversations from API
  const loadConversations = useCallback(async (includeHidden: boolean = false) => {
    try {
      const data = await api.getConversations(includeHidden);
      setConversations(data);
    } catch (err) {
      console.error("Failed to load conversations:", err);
      setError({
        message: "Failed to load conversations",
        code: "LOAD_ERROR",
      });
    }
  }, []);

  // Load folders from API
  const loadFolders = useCallback(async (includeHidden: boolean = false) => {
    try {
      const data = await api.getFolders(includeHidden);
      setFolders(data);
    } catch (err) {
      console.error("Failed to load folders:", err);
      setError({
        message: "Failed to load folders",
        code: "LOAD_ERROR",
      });
    }
  }, []);

  // Load both folders and conversations (convenience method for showHidden toggle)
  const loadFoldersAndConversations = useCallback(async (includeHidden: boolean = false) => {
    await Promise.all([
      loadFolders(includeHidden),
      loadConversations(includeHidden),
    ]);
  }, [loadFolders, loadConversations]);

  // Load presets for current model
  const loadPresets = useCallback(async () => {
    try {
      const data = await api.getPresets(settings.model_id);
      setPresets(data);
    } catch (err) {
      console.error("Failed to load presets:", err);
    }
  }, [settings.model_id]);

  // Normalize messages to handle old search query format (string[] -> SearchQuery[])
  const normalizeMessages = useCallback((messages: Message[]): Message[] => {
    return messages.map((msg) => {
      if (msg.search && msg.search.queries) {
        return {
          ...msg,
          search: {
            ...msg.search,
            queries: msg.search.queries.map(normalizeSearchQuery),
          },
        };
      }
      return msg;
    });
  }, []);

  // Exit builder mode helper
  const exitBuilderMode = useCallback(() => {
    setIsBuilderMode(false);
    setBuilderMessages([]);
  }, []);

  // Inner select conversation (no guard)
  const selectConversationInner = useCallback(async (id: string) => {
    // If switching away from the streaming conversation, store its state
    // so we can restore it when user switches back (pending user message isn't in DB yet)
    if (
      streamingConversationIdRef.current &&
      currentConversation?.id === streamingConversationIdRef.current &&
      id !== streamingConversationIdRef.current
    ) {
      streamingConversationDataRef.current = {
        conversation: currentConversation,
        messages,
        settings,
        stats: conversationStats,
        isNew: isNewConversation,
      };
    }

    // If switching to the streaming conversation, restore from stored state
    if (id === streamingConversationIdRef.current && streamingConversationDataRef.current) {
      const data = streamingConversationDataRef.current;
      setCurrentConversation(data.conversation);
      setMessages(data.messages);
      setSettings(data.settings);
      setConversationStats(data.stats);
      setIsNewConversation(data.isNew);
      setError(null);
      return;
    }

    try {
      const conversation = await api.getConversation(id);
      setCurrentConversation(conversation);
      setMessages(normalizeMessages(conversation.messages));
      setSettings(conversation.settings);
      setConversationStats(conversation.stats);
      setIsNewConversation(false);
      setError(null);
    } catch (err) {
      console.error("Failed to load conversation:", err);
      setError({
        message: "Failed to load conversation",
        code: "LOAD_ERROR",
      });
    }
  }, [normalizeMessages, currentConversation, messages, settings, conversationStats, isNewConversation]);

  // Select conversation (with builder mode guard)
  const selectConversation = useCallback(async (id: string) => {
    // Close bookmark modal on conversation switch
    setBookmarkModalOpen(false);
    // Exit boundary selection mode on conversation switch
    if (isBoundarySelectionMode) {
      exitBoundarySelection(true);
    }
    // Guard: if in builder mode with messages, show discard modal
    if (isBuilderMode && builderMessages.length > 0) {
      setBuilderDiscardModal({
        action: () => {
          exitBuilderMode();
          selectConversationInner(id);
        },
      });
      return;
    }
    selectConversationInner(id);
  }, [isBoundarySelectionMode, exitBoundarySelection, isBuilderMode, builderMessages, exitBuilderMode, selectConversationInner]);

  // Inner create new conversation (reset to empty state, no guard)
  const createConversationInner = useCallback(() => {
    setCurrentConversation(null);
    setMessages([]);
    setSettings(DEFAULT_SETTINGS);
    setPendingPresetId(null);
    setConversationStats(null);
    setIsNewConversation(true);
    setError(null);
    setSettingsOpen(false);
    // Exit builder mode if active
    setIsBuilderMode(false);
    setBuilderMessages([]);
    // Exit boundary selection mode if active
    setIsBoundarySelectionMode(false);
    setBoundarySelection({ headBoundary: null, tailBoundary: null });
  }, []);

  // Create new conversation (with builder mode guard)
  const createConversation = useCallback(() => {
    // Close bookmark modal on new conversation
    setBookmarkModalOpen(false);
    // Exit boundary selection mode on new conversation
    if (isBoundarySelectionMode) {
      exitBoundarySelection(true);
    }
    // Guard: if in builder mode with messages, show discard modal
    if (isBuilderMode && builderMessages.length > 0) {
      setBuilderDiscardModal({
        action: () => {
          createConversationInner();
        },
      });
      return;
    }
    createConversationInner();
  }, [isBoundarySelectionMode, exitBoundarySelection, isBuilderMode, builderMessages, createConversationInner]);

  // Finish building: create conversation from builder messages via API
  const finishBuilding = useCallback(async () => {
    if (builderMessages.length === 0) return;

    try {
      const newConv = await api.buildConversation({
        title: "New Conversation",
        settings: settings,
        preset_id: pendingPresetId ?? undefined,
        messages: builderMessages,
      });

      setCurrentConversation(newConv);
      setMessages(newConv.messages);
      setConversationStats(newConv.stats);
      setIsNewConversation(false);
      setIsBuilderMode(false);
      setBuilderMessages([]);

      // Add to sidebar
      setConversations((prev) => [
        {
          id: newConv.id,
          title: newConv.title,
          model: newConv.model,
          folder_id: newConv.folder_id,
          preset_id: newConv.preset_id,
          is_hidden: newConv.is_hidden,
          is_starred: newConv.is_starred,
          updated_at: newConv.updated_at,
          message_count: newConv.messages.length,
          stats: newConv.stats,
          conversation_origin: newConv.conversation_origin,
          built_message_count: newConv.built_message_count,
        },
        ...prev,
      ]);
    } catch (err) {
      console.error("Failed to build conversation:", err);
      setError({
        message: "Failed to build conversation. Please try again.",
        code: "BUILD_ERROR",
      });
    }
  }, [builderMessages, settings, pendingPresetId]);

  // Update conversation
  const updateConversation = useCallback(
    async (updates: Partial<Conversation>) => {
      // Extract ID from updates if provided, otherwise use current conversation
      const targetId = updates.id || currentConversation?.id;
      if (!targetId) return;

      try {
        const updated = await api.updateConversation(targetId, {
          title: updates.title,
          folder_id: updates.folder_id,
          preset_id: updates.preset_id,
          settings: updates.settings,
        });

        // Only update currentConversation state if we're updating the selected conversation
        if (currentConversation?.id === updated.id) {
          setCurrentConversation(updated);
          // Also update local settings state to keep in sync
          if (updates.settings) {
            setSettings(updated.settings);
          }
        }

        // Always update in the list
        setConversations((prev) =>
          prev.map((c) =>
            c.id === updated.id
              ? {
                  ...c,
                  title: updated.title,
                  folder_id: updated.folder_id,
                  preset_id: updated.preset_id,
                  updated_at: updated.updated_at,
                }
              : c
          )
        );
      } catch (err) {
        console.error("Failed to update conversation:", err);
        setError({
          message: "Failed to update conversation",
          code: "UPDATE_ERROR",
        });
      }
    },
    [currentConversation]
  );

  // Delete conversation
  const deleteConversation = useCallback(
    async (id: string) => {
      try {
        await api.deleteConversation(id);
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (currentConversation?.id === id) {
          setCurrentConversation(null);
          setMessages([]);
          setIsNewConversation(true);
          setConversationStats(null);
        }
      } catch (err) {
        console.error("Failed to delete conversation:", err);
        setError({
          message: "Failed to delete conversation",
          code: "DELETE_ERROR",
        });
      }
    },
    [currentConversation]
  );

  // Duplicate conversation
  const duplicateConversation = useCallback(
    async (id: string) => {
      try {
        const summary = await api.duplicateConversation(id);
        setConversations((prev) => [summary, ...prev]);
        await selectConversationInner(summary.id);
      } catch (err) {
        console.error("Failed to duplicate conversation:", err);
        setError({
          message: "Failed to duplicate conversation",
          code: "DUPLICATE_ERROR",
        });
      }
    },
    [selectConversationInner]
  );

  // Compact and fork conversation
  const compactAndFork = useCallback(
    async (id: string, tailMessageCount: number, instructions?: string, headMessageCount?: number, nudgeReasoning?: boolean) => {
      const summary = await api.compactAndFork(id, {
        tail_message_count: tailMessageCount,
        head_message_count: headMessageCount || undefined,
        compaction_instructions: instructions || undefined,
        nudge_reasoning: nudgeReasoning || undefined,
      });
      // Store params AFTER API returns — setting before would trigger the
      // reasoning warning useEffect against the CURRENT conversation (not the fork)
      setLastCompactionParams({
        sourceId: id,
        forkId: summary.id,
        tailMessageCount,
        headMessageCount: headMessageCount || 0,
        instructions: instructions || undefined,
      });
      setConversations((prev) => [summary, ...prev]);
      await selectConversationInner(summary.id);
    },
    [selectConversationInner]
  );

  // Create folder
  const createFolder = useCallback(async (name: string): Promise<Folder> => {
    const newFolder = await api.createFolder({ name });
    setFolders((prev) => [newFolder, ...prev]);
    return newFolder;
  }, []);

  // Update folder
  const updateFolder = useCallback(async (id: string, name: string) => {
    try {
      const updated = await api.updateFolder(id, { name });
      setFolders((prev) =>
        prev.map((f) => (f.id === id ? updated : f))
      );
    } catch (err) {
      console.error("Failed to update folder:", err);
      setError({
        message: "Failed to update folder",
        code: "UPDATE_ERROR",
      });
    }
  }, []);

  // Delete folder
  const deleteFolder = useCallback(
    async (id: string) => {
      try {
        await api.deleteFolder(id);
        setFolders((prev) => prev.filter((f) => f.id !== id));
        // Also remove conversations in this folder from local state
        setConversations((prev) => prev.filter((c) => c.folder_id !== id));
        // If current conversation was in this folder, reset
        if (currentConversation?.folder_id === id) {
          setCurrentConversation(null);
          setMessages([]);
          setIsNewConversation(true);
          setConversationStats(null);
        }
      } catch (err) {
        console.error("Failed to delete folder:", err);
        setError({
          message: "Failed to delete folder",
          code: "DELETE_ERROR",
        });
      }
    },
    [currentConversation]
  );

  // Move conversation to folder
  const moveConversationToFolder = useCallback(
    async (conversationId: string, folderId: string | null) => {
      try {
        const updated = await api.updateConversation(conversationId, {
          folder_id: folderId,
        });
        // Use response to update both folder_id and is_hidden
        // (is_hidden may change if moving into a hidden folder)
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? { ...c, folder_id: updated.folder_id, is_hidden: updated.is_hidden }
              : c
          )
        );
        if (currentConversation?.id === conversationId) {
          setCurrentConversation((prev) =>
            prev
              ? { ...prev, folder_id: updated.folder_id, is_hidden: updated.is_hidden }
              : null
          );
        }
      } catch (err) {
        console.error("Failed to move conversation:", err);
        setError({
          message: "Failed to move conversation",
          code: "UPDATE_ERROR",
        });
      }
    },
    [currentConversation]
  );

  // Toggle folder hidden status (cascades to all conversations in folder)
  const toggleFolderHidden = useCallback(
    async (id: string, isHidden: boolean, removeFromList: boolean = false) => {
      try {
        await api.updateFolder(id, { is_hidden: isHidden });

        if (isHidden && removeFromList) {
          // Remove folder and its conversations from local state (triggers exit animation)
          setFolders((prev) => prev.filter((f) => f.id !== id));
          setConversations((prev) => prev.filter((c) => c.folder_id !== id));
        } else {
          // Just update the is_hidden property
          setFolders((prev) =>
            prev.map((f) => (f.id === id ? { ...f, is_hidden: isHidden } : f))
          );
          setConversations((prev) =>
            prev.map((c) =>
              c.folder_id === id ? { ...c, is_hidden: isHidden } : c
            )
          );
        }

        // If current conversation was in this folder and we're hiding, deselect
        if (isHidden && currentConversation?.folder_id === id) {
          setCurrentConversation(null);
          setMessages([]);
          setIsNewConversation(true);
          setConversationStats(null);
        }
      } catch (err) {
        console.error("Failed to toggle folder visibility:", err);
        setError({
          message: "Failed to update folder visibility",
          code: "UPDATE_ERROR",
        });
      }
    },
    [currentConversation]
  );

  // Toggle folder starred status
  const toggleFolderStarred = useCallback(
    async (id: string, isStarred: boolean) => {
      try {
        await api.updateFolder(id, { is_starred: isStarred });
        setFolders((prev) =>
          prev.map((f) => (f.id === id ? { ...f, is_starred: isStarred } : f))
        );
      } catch (err) {
        console.error("Failed to toggle folder starred:", err);
        setError({
          message: "Failed to update folder",
          code: "UPDATE_ERROR",
        });
      }
    },
    []
  );

  // Toggle conversation hidden status
  const toggleConversationHidden = useCallback(
    async (id: string, isHidden: boolean, removeFromList: boolean = false) => {
      try {
        await api.updateConversation(id, { is_hidden: isHidden });

        if (isHidden && removeFromList) {
          // Remove conversation from local state (triggers exit animation)
          setConversations((prev) => prev.filter((c) => c.id !== id));
        } else {
          // Just update the is_hidden property
          setConversations((prev) =>
            prev.map((c) => (c.id === id ? { ...c, is_hidden: isHidden } : c))
          );
        }

        // If this is the current conversation and we're hiding, deselect
        if (isHidden && currentConversation?.id === id) {
          setCurrentConversation(null);
          setMessages([]);
          setIsNewConversation(true);
          setConversationStats(null);
        }
      } catch (err) {
        console.error("Failed to toggle conversation visibility:", err);
        setError({
          message: "Failed to update conversation visibility",
          code: "UPDATE_ERROR",
        });
      }
    },
    [currentConversation]
  );

  // Toggle conversation starred status
  const toggleConversationStarred = useCallback(
    async (id: string, isStarred: boolean) => {
      try {
        await api.updateConversation(id, { is_starred: isStarred });
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, is_starred: isStarred } : c))
        );
        // Also update currentConversation if it's the same
        if (currentConversation?.id === id) {
          setCurrentConversation((prev) =>
            prev ? { ...prev, is_starred: isStarred } : null
          );
        }
      } catch (err) {
        console.error("Failed to toggle conversation starred:", err);
        setError({
          message: "Failed to update conversation",
          code: "UPDATE_ERROR",
        });
      }
    },
    [currentConversation]
  );

  // Send message with SSE streaming
  const sendMessage = useCallback(
    async (content: string, searchMode: SearchMode = 'off', images?: ImageAttachment[]) => {
      if (isStreaming) return;

      const searchEnabled = searchMode !== 'off';
      const superSearchEnabled = searchMode === 'super';

      // Create AbortController for this request
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      // Save message content in case user stops generation
      setPendingMessage(content);
      setPendingAttachments(images ?? []);

      // Show user message immediately
      const userMessage: Message = {
        role: "user",
        content,
        images: images && images.length > 0 ? images : undefined,
      };
      setMessages((prev) => [...prev, userMessage]);
      setIsStreaming(true);
      setIsReasoning(false);
      setIsSearching(searchEnabled);
      setSearchStatus(searchEnabled ? 'generating_queries' : null);
      setSearchQueryCount(null);
      setStreamingContent("");
      setStreamingReasoning("");
      setError(null);

      let conversationId = currentConversation?.id;

      // If this is a new conversation, create it first
      if (isNewConversation || !conversationId) {
        try {
          const newConv = await api.createConversation({
            title: "New Conversation",
            settings: settings,
            preset_id: pendingPresetId ?? undefined,
          });
          // Clear pending preset ID after conversation is created
          setPendingPresetId(null);
          conversationId = newConv.id;
          setCurrentConversation(newConv);
          // Sync ref immediately to avoid race condition with useEffect
          currentConversationIdRef.current = newConv.id;
          setIsNewConversation(false);
          // Add to conversations list
          setConversations((prev) => [
            {
              id: newConv.id,
              title: newConv.title,
              model: newConv.model,
              folder_id: newConv.folder_id,
              preset_id: newConv.preset_id,
              is_hidden: newConv.is_hidden,
              is_starred: newConv.is_starred,
              updated_at: newConv.updated_at,
              message_count: 0,
              stats: newConv.stats,
            },
            ...prev,
          ]);
        } catch (err) {
          console.error("Failed to create conversation:", err);
          setError({
            message: "Failed to create conversation",
            code: "CREATE_ERROR",
          });
          setIsStreaming(false);
          // Remove the optimistically added user message
          setMessages((prev) => prev.slice(0, -1));
          return;
        }
      }

      streamingConversationIdRef.current = conversationId;
      setStreamingConversationId(conversationId || null);
      let fullContent = "";
      let fullReasoning = "";

      try {
        await api.sendChatMessage(
          conversationId,
          content,
          {
            onToken: (tokenContent) => {
              // Always accumulate content regardless of which conversation is viewed
              fullContent += tokenContent;

              // Only update UI if still viewing the streaming conversation
              const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;
              if (isViewingSameConv) {
                // First content token means reasoning phase is over
                if (fullContent.length === tokenContent.length && fullReasoning) {
                  setIsReasoning(false);
                }
                if (isSearching) {
                  setIsSearching(false);
                  setSearchStatus(null);
                }
                setStreamingContent(fullContent);
              }
            },
            onReasoning: (reasoningContent) => {
              // Always accumulate reasoning regardless of which conversation is viewed
              const isFirstReasoning = !fullReasoning;
              fullReasoning += reasoningContent;

              // Only update UI if still viewing the streaming conversation
              const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;
              if (isViewingSameConv) {
                // First reasoning token - switch to reasoning mode (search phase is over)
                if (isFirstReasoning) {
                  setIsReasoning(true);
                  setIsSearching(false);
                  setSearchStatus(null);
                }
                setStreamingReasoning(fullReasoning);
              }
            },
            onSearching: (searchData) => {
              // Only update UI if still viewing the streaming conversation
              const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;
              if (isViewingSameConv) {
                setIsSearching(true);
                setSearchStatus(searchData.status);
                if (searchData.query_count) {
                  setSearchQueryCount(searchData.query_count);
                }
              }
            },
            onSearchComplete: (searchData) => {
              // Only update UI/messages if still viewing the streaming conversation
              const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;
              if (isViewingSameConv) {
                // Update user message with search data immediately so SearchBlock renders during streaming
                setMessages((prev) => {
                  if (prev.length > 0) {
                    const updatedMessages = [...prev];
                    const lastUserIdx = updatedMessages.length - 1;
                    if (updatedMessages[lastUserIdx]?.role === "user") {
                      updatedMessages[lastUserIdx] = {
                        ...updatedMessages[lastUserIdx],
                        search: {
                          enabled: true,
                          mode: searchData.mode ?? 'standard',
                          queries: searchData.queries,
                          results: searchData.results,
                          cost_usd: searchData.cost_usd,
                          source_start_index: searchData.source_start_index,
                        },
                      };
                      return updatedMessages;
                    }
                  }
                  return prev;
                });
                setIsSearching(false);
              }
            },
            onDone: (data) => {
              // Check if user is still viewing the streaming conversation
              const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;

              // Only update local messages/stats if still viewing the same conversation
              // If user switched away, backend already saved the message - they'll see it when they return
              if (isViewingSameConv) {
                // Add the complete assistant message
                const assistantMessage: Message = {
                  role: "assistant",
                  content: fullContent,
                  reasoning_content: fullReasoning || undefined,
                  stats: data.stats,
                  created_at: data.assistant_created_at,
                };
                setMessages((prev) => {
                  const updatedMessages = [...prev];
                  const lastUserIdx = updatedMessages.length - 1;
                  if (updatedMessages[lastUserIdx]?.role === "user") {
                    // Stamp user message with server-authoritative sent time
                    updatedMessages[lastUserIdx] = {
                      ...updatedMessages[lastUserIdx],
                      created_at: data.user_created_at ?? updatedMessages[lastUserIdx].created_at,
                    };
                    // If search was used, also attach search data
                    if (data.search) {
                      updatedMessages[lastUserIdx] = {
                        ...updatedMessages[lastUserIdx],
                        search: {
                          enabled: true,
                          mode: data.search.mode ?? 'standard',
                          queries: data.search.queries,
                          results: data.search.results,
                          cost_usd: data.search_cost_usd ?? 0,
                          source_start_index: data.search.source_start_index,
                        },
                      };
                    }
                  }
                  return [...updatedMessages, assistantMessage];
                });
                setConversationStats(data.conversation_stats);
                // Update currentConversation stats for context % display
                setCurrentConversation((prev) =>
                  prev ? { ...prev, stats: data.conversation_stats } : prev
                );
              }

              // Always clear streaming state (regardless of which conversation is viewed)
              setStreamingContent("");
              setStreamingReasoning("");
              setIsStreaming(false);
              setIsReasoning(false);
              setIsSearching(false);
              setSearchStatus(null);
              setSearchQueryCount(null);
              setPendingMessage(""); // Clear pending on success
              setPendingAttachments([]);
              abortControllerRef.current = null;

              // Always update conversation in sidebar list
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === streamingConversationIdRef.current
                    ? {
                        ...c,
                        updated_at: new Date().toISOString(),
                        message_count: c.message_count + 2,
                        stats: data.conversation_stats,
                      }
                    : c
                )
              );

              // Clear tracking refs/state
              streamingConversationIdRef.current = null;
              streamingConversationDataRef.current = null;
              setStreamingConversationId(null);
            },
            onError: (errorData) => {
              // Check if user is still viewing the streaming conversation
              const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;

              const isQueryGenError = errorData.code === "QUERY_GEN_ERROR"
                || errorData.code === "QUERY_GEN_INVALID_JSON"
                || errorData.code === "QUERY_GEN_EMPTY";

              if (isViewingSameConv) {
                if (isQueryGenError) {
                  // Query gen failure: friendly message, repopulate input for easy retry
                  setError({
                    code: errorData.code,
                    message: "Search query generation failed. Please rephrase your message to more explicitly instruct that it should search the web.",
                  });
                  setPendingMessage(content);
                  setPendingAttachments(images ?? []);
                } else {
                  setError(errorData);
                  setPendingMessage(content);
                  setPendingAttachments(images ?? []);
                }
                // Remove the optimistically added user message on error
                setMessages((prev) => prev.slice(0, -1));
              }

              // Always clear streaming state
              setStreamingContent("");
              setStreamingReasoning("");
              setIsStreaming(false);
              setIsReasoning(false);
              setIsSearching(false);
              setSearchStatus(null);
              setSearchQueryCount(null);
              streamingConversationIdRef.current = null;
              streamingConversationDataRef.current = null;
              setStreamingConversationId(null);
              abortControllerRef.current = null;
            },
          },
          settings,
          abortController.signal,
          searchEnabled,
          images,
          superSearchEnabled
        );
      } catch (err) {
        // Check if this was an abort (user clicked stop)
        if (err instanceof Error && err.name === "AbortError") {
          // Abort is handled by stopGeneration, don't set error
          return;
        }

        console.error("Failed to send message:", err);

        // Check if user is still viewing the streaming conversation
        const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;

        // Only show error and remove user message if still viewing the same conversation
        if (isViewingSameConv) {
          setError({
            message: "Failed to send message",
            code: "STREAM_ERROR",
          });
          setPendingMessage(content);
          setPendingAttachments(images ?? []);
          // Remove the optimistically added user message
          setMessages((prev) => prev.slice(0, -1));
        }

        // Always clear streaming state
        setStreamingContent("");
        setStreamingReasoning("");
        setIsStreaming(false);
        setIsReasoning(false);
        setIsSearching(false);
        setSearchStatus(null);
        setSearchQueryCount(null);
        streamingConversationIdRef.current = null;
        streamingConversationDataRef.current = null;
        setStreamingConversationId(null);
        abortControllerRef.current = null;
      }
    },
    [isStreaming, isSearching, currentConversation, isNewConversation, settings, pendingPresetId]
  );

  // Stop generation - abort the current request and restore state
  const stopGeneration = useCallback(() => {
    if (!isStreaming || !abortControllerRef.current) return;

    // Check if user is viewing the streaming conversation
    const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;

    // Abort the fetch request
    abortControllerRef.current.abort();
    abortControllerRef.current = null;

    // Clear streaming state
    setStreamingContent("");
    setStreamingReasoning("");
    setIsStreaming(false);
    setIsReasoning(false);
    setIsSearching(false);
    setSearchStatus(null);
    setSearchQueryCount(null);

    // Only remove the optimistically added user message if viewing the same conversation
    // If user switched away, the streaming conversation's messages aren't in local state
    if (isViewingSameConv) {
      setMessages((prev) => prev.slice(0, -1));
    }

    // pendingMessage and pendingAttachments are already set and will be used to repopulate input
    streamingConversationIdRef.current = null;
    streamingConversationDataRef.current = null;
    setStreamingConversationId(null);
  }, [isStreaming]);

  // Clear pending message (called by InputArea after consuming it)
  const clearPendingMessage = useCallback(() => {
    setPendingMessage("");
    setPendingAttachments([]);
  }, []);

  // Edit message - truncates at the message index and resends with new content
  const editMessage = useCallback(
    async (index: number, newContent: string, images?: ImageAttachment[], searchMode: SearchMode = 'off') => {
      if (isStreaming || !currentConversation) return;

      const searchEnabled = searchMode !== 'off';
      const superSearchEnabled = searchMode === 'super';

      const conversationId = currentConversation.id;
      const originalMessages = [...messages];

      // Build the new message list: messages up to (not including) index + edited user message
      const truncatedMessages = messages.slice(0, index);
      const editedUserMessage: Message = {
        role: "user",
        content: newContent,
        images: images && images.length > 0 ? images : undefined,
      };

      // Optimistically show edited message
      setMessages([...truncatedMessages, editedUserMessage]);
      setIsStreaming(true);
      setIsReasoning(false);
      setIsSearching(searchEnabled);
      setSearchStatus(searchEnabled ? 'generating_queries' : null);
      setSearchQueryCount(null);
      setStreamingContent("");
      setStreamingReasoning("");
      setError(null);
      streamingConversationIdRef.current = conversationId;
      setStreamingConversationId(conversationId);

      try {
        // 1. Truncate on backend (remove from index onward)
        const updated = await api.truncateConversation(conversationId, index);

        // Update local state with backend response
        setCurrentConversation(updated);
        setConversationStats(updated.stats);

        // 2. Send the edited message
        let fullContent = "";
        let fullReasoning = "";

        await api.sendChatMessage(conversationId, newContent, {
          onToken: (tokenContent) => {
            if (fullReasoning) {
              setIsReasoning(false);
            }
            fullContent += tokenContent;
            if (isSearching) {
              setIsSearching(false);
              setSearchStatus(null);
            }
            setStreamingContent(fullContent);
          },
          onReasoning: (reasoningContent) => {
            if (!fullReasoning) {
              setIsReasoning(true);
              setIsSearching(false);
              setSearchStatus(null);
            }
            fullReasoning += reasoningContent;
            setStreamingReasoning(fullReasoning);
          },
          onSearching: (searchData) => {
            setIsSearching(true);
            setSearchStatus(searchData.status);
            if (searchData.query_count) {
              setSearchQueryCount(searchData.query_count);
            }
          },
          onSearchComplete: (searchData) => {
            setMessages((prev) => {
              if (prev.length > 0) {
                const updatedMessages = [...prev];
                const lastUserIdx = updatedMessages.length - 1;
                if (updatedMessages[lastUserIdx]?.role === "user") {
                  updatedMessages[lastUserIdx] = {
                    ...updatedMessages[lastUserIdx],
                    search: {
                      enabled: true,
                      mode: searchData.mode ?? 'standard',
                      queries: searchData.queries,
                      results: searchData.results,
                      cost_usd: searchData.cost_usd,
                      source_start_index: searchData.source_start_index,
                    },
                  };
                  return updatedMessages;
                }
              }
              return prev;
            });
            setIsSearching(false);
          },
          onDone: (data) => {
            const assistantMessage: Message = {
              role: "assistant",
              content: fullContent,
              reasoning_content: fullReasoning || undefined,
              stats: data.stats,
              created_at: data.assistant_created_at,
            };
            setMessages((prev) => {
              // Start from prev to preserve search data added by onSearchComplete
              const userMsg = prev.length > 0 && prev[prev.length - 1]?.role === "user"
                ? { ...prev[prev.length - 1] }
                : { ...editedUserMessage };
              // Stamp user message with server-authoritative sent time (edit+regenerate is a fresh send)
              if (data.user_created_at) {
                userMsg.created_at = data.user_created_at;
              }
              // Update user message with search data from done event if present
              if (data.search) {
                userMsg.search = {
                  enabled: true,
                  mode: data.search.mode ?? 'standard',
                  queries: data.search.queries,
                  results: data.search.results,
                  cost_usd: data.search_cost_usd ?? 0,
                  source_start_index: data.search.source_start_index,
                };
              }
              return [...truncatedMessages, userMsg, assistantMessage];
            });
            setStreamingContent("");
            setStreamingReasoning("");
            setIsStreaming(false);
            setIsReasoning(false);
            setIsSearching(false);
            setSearchStatus(null);
            setSearchQueryCount(null);
            streamingConversationIdRef.current = null;
            streamingConversationDataRef.current = null;
            setStreamingConversationId(null);
            setConversationStats(data.conversation_stats);

            // Update conversation in list
            setConversations((prev) =>
              prev.map((c) =>
                c.id === conversationId
                  ? {
                      ...c,
                      updated_at: new Date().toISOString(),
                      message_count: truncatedMessages.length + 2,
                      stats: data.conversation_stats,
                    }
                  : c
              )
            );
            // Update currentConversation stats for context % display
            setCurrentConversation((prev) =>
              prev ? { ...prev, stats: data.conversation_stats } : prev
            );
          },
          onError: (errorData) => {
            setError(errorData);
            setStreamingContent("");
            setStreamingReasoning("");
            setIsStreaming(false);
            setIsReasoning(false);
            setIsSearching(false);
            setSearchStatus(null);
            setSearchQueryCount(null);
            streamingConversationIdRef.current = null;
            streamingConversationDataRef.current = null;
            setStreamingConversationId(null);
            // Revert to original messages on error
            setMessages(originalMessages);
          },
        }, settings, undefined, searchEnabled, images, superSearchEnabled);
      } catch (err) {
        console.error("Failed to edit message:", err);
        setError({
          message: "Failed to edit message",
          code: "EDIT_ERROR",
        });
        setStreamingContent("");
        setStreamingReasoning("");
        setIsStreaming(false);
        setIsReasoning(false);
        setIsSearching(false);
        setSearchStatus(null);
        setSearchQueryCount(null);
        streamingConversationIdRef.current = null;
        streamingConversationDataRef.current = null;
        setStreamingConversationId(null);
        setMessages(originalMessages);
      }
    },
    [isStreaming, currentConversation, messages, settings]
  );

  // Edit assistant message - updates only the content, preserves stats and reasoning
  const editAssistantMessage = useCallback(
    async (index: number, newContent: string) => {
      if (isStreaming || !currentConversation) return;

      const message = messages[index];
      if (!message || message.role !== "assistant") return;

      const conversationId = currentConversation.id;
      const originalMessages = [...messages];

      // Optimistically update the message content
      const updatedMessages = [...messages];
      updatedMessages[index] = {
        ...message,
        content: newContent,
      };
      setMessages(updatedMessages);

      try {
        // Update on backend
        await api.updateMessageContent(conversationId, index, newContent);
      } catch (err) {
        console.error("Failed to edit assistant message:", err);
        setError({
          message: "Failed to edit message",
          code: "EDIT_ERROR",
        });
        // Revert to original messages on error
        setMessages(originalMessages);
      }
    },
    [isStreaming, currentConversation, messages]
  );

  // Save user message without regenerating - updates content and images only
  const saveUserMessageOnly = useCallback(
    async (index: number, newContent: string, images?: ImageAttachment[]) => {
      if (isStreaming || !currentConversation) return;

      const message = messages[index];
      if (!message || message.role !== "user") return;

      const conversationId = currentConversation.id;
      const originalMessages = [...messages];

      // Optimistically update the message
      const updatedMessages = [...messages];
      updatedMessages[index] = {
        ...message,
        content: newContent,
        images: images && images.length > 0 ? images : undefined,
      };
      setMessages(updatedMessages);

      try {
        await api.updateMessageContent(conversationId, index, newContent, images);
      } catch (err) {
        console.error("Failed to save user message:", err);
        setError({
          message: "Failed to save message",
          code: "EDIT_ERROR",
        });
        setMessages(originalMessages);
      }
    },
    [isStreaming, currentConversation, messages]
  );

  // Delete message pair - removes the last user + assistant message pair
  const deleteMessagePair = useCallback(async () => {
    if (messages.length < 2 || !currentConversation) return;

    const conversationId = currentConversation.id;
    const originalMessages = [...messages];

    // Optimistically remove last pair
    const truncatedMessages = messages.slice(0, -2);
    setMessages(truncatedMessages);
    setDeleteModal(null); // Close the modal
    setError(null);

    try {
      // Truncate to remove last 2 messages
      const truncateIndex = messages.length - 2;
      const updated = await api.truncateConversation(conversationId, truncateIndex);

      setCurrentConversation(updated);
      setMessages(normalizeMessages(updated.messages));
      setConversationStats(updated.stats);

      // Update in list
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                updated_at: updated.updated_at,
                message_count: updated.messages.length,
                stats: updated.stats,
              }
            : c
        )
      );
    } catch (err) {
      console.error("Failed to delete message pair:", err);
      setError({
        message: "Failed to delete messages",
        code: "DELETE_ERROR",
      });
      setMessages(originalMessages);
    }
  }, [messages, currentConversation]);

  // Delete a single message at a given index
  const deleteSingleMessage = useCallback(
    async (index: number) => {
      if (!currentConversation) return;

      const conversationId = currentConversation.id;
      const originalMessages = [...messages];

      // Optimistically remove the message
      const updatedMessages = [...messages];
      updatedMessages.splice(index, 1);
      setMessages(updatedMessages);
      setDeleteModal(null);
      setError(null);

      try {
        const updated = await api.deleteSingleMessage(conversationId, index);
        setCurrentConversation(updated);
        setMessages(normalizeMessages(updated.messages));
        setConversationStats(updated.stats);

        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  updated_at: updated.updated_at,
                  message_count: updated.messages.length,
                  stats: updated.stats,
                }
              : c
          )
        );
      } catch (err) {
        console.error("Failed to delete message:", err);
        setError({
          message: "Failed to delete message",
          code: "DELETE_ERROR",
        });
        setMessages(originalMessages);
      }
    },
    [messages, currentConversation]
  );

  // Toggle bookmark on a message
  const toggleBookmark = useCallback(
    async (index: number) => {
      if (!currentConversation) return;
      const message = messages[index];
      if (!message) return;

      const conversationId = currentConversation.id;
      const originalMessages = [...messages];
      const newBookmarked = !message.bookmarked;

      // Optimistic update
      const updatedMessages = [...messages];
      updatedMessages[index] = { ...message, bookmarked: newBookmarked };
      setMessages(updatedMessages);

      try {
        await api.toggleMessageBookmark(conversationId, index, newBookmarked);
      } catch (err) {
        console.error("Failed to toggle bookmark:", err);
        setMessages(originalMessages);
      }
    },
    [currentConversation, messages]
  );

  // Regenerate response - uses dedicated backend endpoint to atomically replace assistant message
  // searchMode: 'none' = no search, 'reuse' = reuse existing search results, 'fresh' = new search
  const regenerateResponse = useCallback(async (searchMode: RegenerateSearchMode = 'none') => {
    // Prevent concurrent regenerate operations (race condition fix)
    if (isRegeneratingRef.current) return;
    if (messages.length < 2 || isStreaming || !currentConversation) return;

    const conversationId = currentConversation.id;
    const lastUserMessageIndex = messages.length - 2;
    const lastUserMessage = messages[lastUserMessageIndex];

    if (lastUserMessage.role !== "user") {
      setError({
        message: "Cannot regenerate - last pair is invalid",
        code: "INVALID_STATE",
      });
      return;
    }

    // For fresh search, inherit super-search mode from the original user message.
    const inheritedSuperSearch =
      searchMode === 'fresh' && lastUserMessage.search?.mode === 'super';

    // Set regeneration lock
    isRegeneratingRef.current = true;

    const originalMessages = [...messages];

    // Optimistically remove last assistant message
    const truncatedMessages = messages.slice(0, -1);
    setMessages(truncatedMessages);
    setIsStreaming(true);
    setIsReasoning(false);
    setStreamingContent("");
    setStreamingReasoning("");
    setError(null);

    // Create abort controller for this regeneration
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    // Track which conversation is streaming
    streamingConversationIdRef.current = conversationId;
    setStreamingConversationId(conversationId);

    try {
      let fullContent = "";
      let fullReasoning = "";

      // Use dedicated regenerate endpoint - it atomically handles:
      // 1. Getting the last user message from DB
      // 2. Removing the last assistant message
      // 3. Streaming a new response
      // 4. Saving ONLY the new assistant message (user message already exists)
      await api.regenerateResponse(
        conversationId,
        {
          onToken: (tokenContent) => {
            // Always accumulate content
            fullContent += tokenContent;

            // Only update UI if still viewing the streaming conversation
            const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;
            if (isViewingSameConv) {
              if (fullReasoning && fullContent.length === tokenContent.length) {
                setIsReasoning(false);
              }
              setStreamingContent(fullContent);
            }
          },
          onReasoning: (reasoningContent) => {
            // Always accumulate reasoning
            const isFirstReasoning = !fullReasoning;
            fullReasoning += reasoningContent;

            // Only update UI if still viewing the streaming conversation
            const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;
            if (isViewingSameConv) {
              if (isFirstReasoning) {
                setIsReasoning(true);
              }
              setStreamingReasoning(fullReasoning);
            }
          },
          onSearchComplete: (searchData) => {
            // Only update messages if still viewing the streaming conversation
            const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;
            if (isViewingSameConv) {
              // Update user message with search data immediately so SearchBlock renders during streaming
              setMessages((prev) => {
                if (prev.length > 0) {
                  const updatedMessages = [...prev];
                  const lastUserIdx = updatedMessages.length - 1;
                  if (updatedMessages[lastUserIdx]?.role === "user") {
                    updatedMessages[lastUserIdx] = {
                      ...updatedMessages[lastUserIdx],
                      search: {
                        enabled: true,
                        mode: searchData.mode ?? 'standard',
                        queries: searchData.queries,
                        results: searchData.results,
                        cost_usd: searchData.cost_usd,
                        source_start_index: searchData.source_start_index,
                      },
                    };
                    return updatedMessages;
                  }
                }
                return prev;
              });
            }
          },
          onDone: (data) => {
            // Check if user is still viewing the streaming conversation
            const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;

            // Only update local messages/stats if still viewing the same conversation
            if (isViewingSameConv) {
              const assistantMessage: Message = {
                role: "assistant",
                content: fullContent,
                reasoning_content: fullReasoning || undefined,
                stats: data.stats,
                created_at: data.assistant_created_at,
              };
              // Update user message with created_at (preserved from original) and search data if present
              let finalTruncatedMessages = truncatedMessages;
              if (truncatedMessages.length > 0) {
                const lastIdx = truncatedMessages.length - 1;
                if (truncatedMessages[lastIdx]?.role === "user") {
                  finalTruncatedMessages = [...truncatedMessages];
                  // Stamp with server-authoritative time (may be null for pre-feature messages)
                  finalTruncatedMessages[lastIdx] = {
                    ...finalTruncatedMessages[lastIdx],
                    created_at: data.user_created_at ?? finalTruncatedMessages[lastIdx].created_at,
                  };
                  if (data.search) {
                    finalTruncatedMessages[lastIdx] = {
                      ...finalTruncatedMessages[lastIdx],
                      search: {
                        enabled: true,
                        mode: data.search.mode ?? 'standard',
                        queries: data.search.queries,
                        results: data.search.results,
                        cost_usd: data.search_cost_usd ?? 0,
                        source_start_index: data.search.source_start_index,
                      },
                    };
                  }
                }
              }
              setMessages([...finalTruncatedMessages, assistantMessage]);
              setConversationStats(data.conversation_stats);
              // Update currentConversation stats for context % display
              setCurrentConversation((prev) =>
                prev ? { ...prev, stats: data.conversation_stats } : prev
              );
            }

            // Always clear streaming state
            setStreamingContent("");
            setStreamingReasoning("");
            setIsStreaming(false);
            setIsReasoning(false);

            // Always update conversation in sidebar list
            setConversations((prev) =>
              prev.map((c) =>
                c.id === conversationId
                  ? {
                      ...c,
                      updated_at: new Date().toISOString(),
                      stats: data.conversation_stats,
                    }
                  : c
              )
            );
          },
          onError: (errorData) => {
            // Check if user is still viewing the streaming conversation
            const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;

            // Only show error and restore messages if still viewing the same conversation
            if (isViewingSameConv) {
              setError(errorData);
              setMessages(originalMessages);
            }

            // Always clear streaming state
            setStreamingContent("");
            setStreamingReasoning("");
            setIsStreaming(false);
            setIsReasoning(false);
          },
        },
        settings,
        abortController.signal,
        searchMode === 'fresh',  // searchEnabled
        searchMode === 'reuse',  // reuseSearch
        inheritedSuperSearch     // superSearchEnabled (only meaningful for fresh)
      );
    } catch (err) {
      // Check if user is still viewing the streaming conversation
      const isViewingSameConv = streamingConversationIdRef.current === currentConversationIdRef.current;

      // Ignore abort errors (user cancelled)
      if (err instanceof Error && err.name === "AbortError") {
        setStreamingContent("");
        setStreamingReasoning("");
        setIsStreaming(false);
        setIsReasoning(false);
        // Only restore messages if still viewing the same conversation
        if (isViewingSameConv) {
          setMessages(originalMessages);
        }
        return;
      }

      console.error("Failed to regenerate:", err);

      // Only show error and restore messages if still viewing the same conversation
      if (isViewingSameConv) {
        setError({
          message: "Failed to regenerate response",
          code: "REGENERATE_ERROR",
        });
        setMessages(originalMessages);
      }

      // Always clear streaming state
      setStreamingContent("");
      setStreamingReasoning("");
      setIsStreaming(false);
      setIsReasoning(false);
    } finally {
      // Always release the regeneration lock and clear tracking
      isRegeneratingRef.current = false;
      abortControllerRef.current = null;
      streamingConversationIdRef.current = null;
      streamingConversationDataRef.current = null;
      setStreamingConversationId(null);
    }
  }, [messages, isStreaming, currentConversation, settings]);

  // Clear error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Update settings
  const updateSettings = useCallback(
    (updates: Partial<ConversationSettings>) => {
      setSettings((prev) => ({ ...prev, ...updates }));
      // If we have a current conversation, also update via API
      if (currentConversation) {
        api
          .updateConversation(currentConversation.id, {
            settings: { ...settings, ...updates },
          })
          .catch((err) => {
            console.error("Failed to save settings:", err);
          });
      }
    },
    [currentConversation, settings]
  );

  // Reset settings
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    if (currentConversation) {
      api
        .updateConversation(currentConversation.id, {
          settings: DEFAULT_SETTINGS,
        })
        .catch((err) => {
          console.error("Failed to reset settings:", err);
        });
    }
  }, [currentConversation]);

  // Load initial data
  useEffect(() => {
    loadModels();
    loadConversations();
    loadFolders();
  }, [loadModels, loadConversations, loadFolders]);

  // Load presets when model_id changes
  useEffect(() => {
    loadPresets();
  }, [loadPresets]);

  // Sync settings to default preset for new conversations
  // This ensures new conversations always use the DB default, not a frontend constant
  useEffect(() => {
    if (isNewConversation && pendingPresetId === null && presets.length > 0) {
      const defaultPreset = presets.find((p) => p.is_default);
      if (defaultPreset) {
        setSettings(defaultPreset.settings);
        setPendingPresetId(defaultPreset.id);
      }
    }
  }, [isNewConversation, pendingPresetId, presets]);

  // Compute isSettingsDirty from current settings and presets
  const isSettingsDirty = useMemo(() => {
    // Get preset_id from current conversation, or use pendingPresetId for new conversations
    const defaultPreset = presets.find((p) => p.is_default);
    const conversationPresetId = currentConversation
      ? currentConversation.preset_id
      : (pendingPresetId ?? defaultPreset?.id ?? null);

    // Find the selected preset
    const selectedPreset = presets.find((p) => p.id === conversationPresetId);

    // Check if preset was deleted
    const isDeletedPreset = conversationPresetId !== null && !selectedPreset;

    // Get preset settings for comparison
    const presetSettings = selectedPreset?.settings ?? null;

    // Settings are dirty if they differ from preset, or if preset was deleted
    return presetSettings ? !settingsEqual(settings, presetSettings) : isDeletedPreset;
  }, [settings, presets, currentConversation, pendingPresetId]);

  const value: AppContextType = useMemo(() => ({
    models,
    defaultModelId,
    getModelInfo,
    conversations,
    currentConversation,
    isNewConversation,
    loadConversations,
    loadFoldersAndConversations,
    selectConversation,
    createConversation,
    updateConversation,
    deleteConversation,
    duplicateConversation,
    compactAndFork,
    lastCompactionParams,
    pendingCompaction,
    setPendingCompaction,
    clearLastCompactionParams,
    folders,
    loadFolders,
    createFolder,
    updateFolder,
    deleteFolder,
    toggleFolderHidden,
    toggleFolderStarred,
    moveConversationToFolder,
    toggleConversationHidden,
    toggleConversationStarred,
    messages,
    streamingContent,
    streamingReasoning,
    isStreaming,
    isReasoning,
    isSearching,
    searchStatus,
    searchQueryCount,
    error,
    pendingMessage,
    pendingAttachments,
    sendMessage,
    stopGeneration,
    editMessage,
    editAssistantMessage,
    saveUserMessageOnly,
    deleteMessagePair,
    deleteSingleMessage,
    toggleBookmark,
    regenerateResponse,
    clearError,
    clearPendingMessage,
    settings,
    updateSettings,
    resetSettings,
    pendingPresetId,
    setPendingPresetId,
    presets,
    loadPresets,
    settingsOpen,
    setSettingsOpen,
    sidebarOpen,
    setSidebarOpen,
    deleteModal,
    setDeleteModal,
    mediaError,
    setMediaError,
    bookmarkModalOpen,
    setBookmarkModalOpen,
    hasVideoAttachments,
    setHasVideoAttachments,
    hasFileAttachments,
    setHasFileAttachments,
    isSettingsDirty,
    conversationStats,
    streamingConversationId,
    isBuilderMode,
    setIsBuilderMode,
    builderMessages,
    setBuilderMessages,
    finishBuilding,
    exitBuilderMode,
    builderDiscardModal,
    setBuilderDiscardModal,
    isBoundarySelectionMode,
    boundarySelection,
    setBoundarySelection,
    enterBoundarySelection,
    exitBoundarySelection,
  }), [
    models,
    defaultModelId,
    getModelInfo,
    conversations,
    currentConversation,
    isNewConversation,
    loadConversations,
    loadFoldersAndConversations,
    selectConversation,
    createConversation,
    updateConversation,
    deleteConversation,
    duplicateConversation,
    compactAndFork,
    lastCompactionParams,
    pendingCompaction,
    clearLastCompactionParams,
    folders,
    loadFolders,
    createFolder,
    updateFolder,
    deleteFolder,
    toggleFolderHidden,
    toggleFolderStarred,
    moveConversationToFolder,
    toggleConversationHidden,
    toggleConversationStarred,
    messages,
    streamingContent,
    streamingReasoning,
    isStreaming,
    isReasoning,
    isSearching,
    searchStatus,
    searchQueryCount,
    error,
    pendingMessage,
    pendingAttachments,
    sendMessage,
    stopGeneration,
    editMessage,
    editAssistantMessage,
    saveUserMessageOnly,
    deleteMessagePair,
    deleteSingleMessage,
    toggleBookmark,
    regenerateResponse,
    clearError,
    clearPendingMessage,
    settings,
    updateSettings,
    resetSettings,
    pendingPresetId,
    setPendingPresetId,
    presets,
    loadPresets,
    settingsOpen,
    setSettingsOpen,
    sidebarOpen,
    setSidebarOpen,
    deleteModal,
    setDeleteModal,
    mediaError,
    setMediaError,
    bookmarkModalOpen,
    setBookmarkModalOpen,
    hasVideoAttachments,
    setHasVideoAttachments,
    hasFileAttachments,
    setHasFileAttachments,
    isSettingsDirty,
    conversationStats,
    streamingConversationId,
    isBuilderMode,
    setIsBuilderMode,
    builderMessages,
    setBuilderMessages,
    finishBuilding,
    exitBuilderMode,
    builderDiscardModal,
    setBuilderDiscardModal,
    isBoundarySelectionMode,
    boundarySelection,
    setBoundarySelection,
    enterBoundarySelection,
    exitBoundarySelection,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
