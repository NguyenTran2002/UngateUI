import { useMemo } from "react";
import { useApp } from "../../contexts/AppContext";
import { useResponsive } from "../../hooks/useResponsive";
import { IconSettings, IconMenu, IconBookmark, IconBookmarkFilled } from "../Icons";
import { ModelSelector } from "./ModelSelector";
import {
  estimateMessagesRemaining,
  calculateContextUsedPercent,
} from "../../utils/stats";

export function Header() {
  const {
    conversationStats,
    currentConversation,
    messages,
    isNewConversation,
    setSettingsOpen,
    getModelInfo,
    isSettingsDirty,
    sidebarOpen,
    setSidebarOpen,
    setBookmarkModalOpen,
  } = useApp();

  const { isDesktop } = useResponsive();

  // Calculate context used percentage on frontend
  const contextPercent = useMemo(() => {
    if (!currentConversation || messages.length === 0) {
      return 0;
    }
    const modelInfo = getModelInfo(currentConversation.settings.model_id);
    return calculateContextUsedPercent(currentConversation, modelInfo.context_window);
  }, [messages, currentConversation, getModelInfo]);
  const meterColor = useMemo(() => {
    if (contextPercent >= 80) return "bg-status-error";
    if (contextPercent >= 60) return "bg-accent-amber";
    return "bg-accent-cyan";
  }, [contextPercent]);

  const meterGlow = useMemo(() => {
    if (contextPercent >= 80) return "shadow-[0_0_10px_rgba(239,68,68,0.4)]";
    if (contextPercent >= 60)
      return "shadow-[0_0_10px_rgba(251,191,36,0.4)]";
    return "shadow-[0_0_10px_rgba(34,211,238,0.4)]";
  }, [contextPercent]);

  // Calculate estimated messages remaining on frontend using marginal tokens
  const estimatedMessagesLeft = useMemo(() => {
    if (!currentConversation || messages.length === 0) {
      return 0;
    }
    const modelInfo = getModelInfo(currentConversation.settings.model_id);
    const contextTokens = currentConversation.stats?.context_tokens ?? 0;
    return estimateMessagesRemaining(messages, contextTokens, modelInfo.context_window);
  }, [messages, currentConversation, getModelInfo]);

  const showMessagesRemaining = useMemo(() => {
    if (!currentConversation) return false;
    if (currentConversation.conversation_origin === "built") {
      // Need at least 2 assistant messages with stats for accurate estimate
      const realAssistantMessages = messages.filter(
        (m) => m.role === "assistant" && m.stats
      );
      return realAssistantMessages.length >= 2;
    }
    return true;
  }, [currentConversation, messages]);

  const bookmarkCount = useMemo(
    () => messages.filter((m) => m.bookmarked).length,
    [messages]
  );

  const formatCost = (cost: number) => {
    if (cost < 0.01) {
      // Less than 1 cent - display in cents
      const cents = cost * 100;
      return `${cents.toFixed(4)}¢`;
    }
    return `$${cost.toFixed(2)}`;
  };

  return (
    <header className="flex-shrink-0 px-3 sm:px-4 lg:px-6 py-3 lg:py-4 border-b border-border flex items-center justify-between gap-2">
      {/* Left: Hamburger (mobile/tablet) + Model selector */}
      <div className="flex items-center gap-2 min-w-0">
        {!isDesktop && !sidebarOpen && (
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 hover:bg-bg-hover rounded transition-colors text-text-muted hover:text-text-primary flex-shrink-0"
          >
            <IconMenu className="w-5 h-5" />
          </button>
        )}
        <ModelSelector />
        {/* Bookmark button */}
        <button
          onClick={() => setBookmarkModalOpen(true)}
          disabled={bookmarkCount === 0}
          className={`p-2 rounded transition-colors flex-shrink-0 ${
            bookmarkCount > 0
              ? "text-accent-amber hover:bg-bg-hover"
              : "text-text-muted/30 cursor-default"
          }`}
          title={bookmarkCount > 0 ? `${bookmarkCount} bookmark${bookmarkCount !== 1 ? "s" : ""}` : "No bookmarks"}
        >
          {bookmarkCount > 0 ? (
            <IconBookmarkFilled className="w-4 h-4" />
          ) : (
            <IconBookmark className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Right: Stats and settings */}
      <div className="flex items-center gap-3 sm:gap-4 lg:gap-6 flex-shrink-0">
        {/* Stats */}
        {currentConversation && !isNewConversation && (
          <>
            {/* Compact stats - visible below xl */}
            <div className="flex xl:hidden items-center gap-2 text-xs text-text-muted">
              <span className="text-accent-cyan glow-cyan">{contextPercent.toFixed(1)}%</span>
              <span className="text-text-muted/50">·</span>
              <span className="text-accent-cyan glow-cyan">
                {formatCost(conversationStats?.total_cost_usd || 0)}
              </span>
            </div>

            {/* Full stats - visible at xl+ (1280px) */}
            <div className="hidden xl:flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-24 h-1 bg-bg-tertiary rounded-full overflow-hidden">
                    <div
                      className={`h-full ${meterColor} ${meterGlow} transition-all duration-300`}
                      style={{ width: `${Math.min(contextPercent, 100)}%` }}
                    />
                  </div>
                  <span className="text-xs text-text-muted">
                    <span className="text-accent-cyan glow-cyan">
                      {contextPercent.toFixed(1)}%
                    </span>{" "}
                    used
                  </span>
                </div>
              </div>

              {showMessagesRemaining && (
                <span className="text-xs text-text-muted">
                  ~{" "}
                  <span className="text-accent-amber glow-amber">
                    {estimatedMessagesLeft}
                  </span>{" "}
                  messages left
                </span>
              )}

              <span className="text-xs text-text-muted">
                <span className="text-accent-cyan glow-cyan">
                  {formatCost(conversationStats?.total_cost_usd || 0)}
                </span>{" "}
                spent
              </span>
            </div>
          </>
        )}

        {/* Settings button */}
        <button
          onClick={() => setSettingsOpen(true)}
          className="btn flex items-center gap-2 py-2 px-2 sm:px-3"
          style={
            isSettingsDirty
              ? {
                  borderColor: "var(--accent-amber)",
                  color: "var(--accent-amber)",
                }
              : undefined
          }
        >
          <IconSettings className="w-4 h-4" />
          <span className="hidden sm:inline">Settings{isSettingsDirty ? " *" : ""}</span>
        </button>
      </div>
    </header>
  );
}
