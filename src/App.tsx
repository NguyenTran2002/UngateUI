import { useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sidebar } from "./components/Sidebar/Sidebar";
import { ChatArea } from "./components/Chat/ChatArea";
import { SettingsDrawer } from "./components/Settings/SettingsDrawer";
import { DeleteModal } from "./components/Modal/DeleteModal";
import { BuilderDiscardModal } from "./components/Modal/BuilderDiscardModal";
import { MediaErrorModal } from "./components/Modal/MediaErrorModal";
import { AppProvider, useApp } from "./contexts/AppContext";
import { useResponsive } from "./hooks/useResponsive";
import { DemoBanner } from "./components/DemoBanner";
import { IS_DEMO_MODE } from "./utils/demoBackend";

function AppContent() {
  const {
    settingsOpen,
    setSettingsOpen,
    deleteModal,
    setDeleteModal,
    builderDiscardModal,
    setBuilderDiscardModal,
    mediaError,
    setMediaError,
    sidebarOpen,
    setSidebarOpen,
  } = useApp();

  const { isMobile } = useResponsive();

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
  }, [setSettingsOpen]);

  const handleCloseDeleteModal = useCallback(() => {
    setDeleteModal(null);
  }, [setDeleteModal]);

  const {
    deleteConversation,
    deleteFolder,
    deleteMessagePair,
    deleteSingleMessage,
  } = useApp();

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteModal) return;

    try {
      if (deleteModal.type === "conversation") {
        await deleteConversation(deleteModal.id);
      } else if (deleteModal.type === "folder") {
        await deleteFolder(deleteModal.id);
      } else if (deleteModal.type === "message_pair") {
        await deleteMessagePair();
      } else if (deleteModal.type === "message" && deleteModal.messageIndex !== undefined) {
        await deleteSingleMessage(deleteModal.messageIndex);
      }
    } catch (err) {
      console.error("Delete failed:", err);
    }

    setDeleteModal(null);
  }, [deleteModal, setDeleteModal, deleteConversation, deleteFolder, deleteMessagePair, deleteSingleMessage]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-bg-primary">
      {IS_DEMO_MODE && <DemoBanner />}
      <div className="flex flex-1 min-h-0">
      {/* Mobile sidebar backdrop */}
      <AnimatePresence>
        {isMobile && sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/50 z-30"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <AnimatePresence>
        {(sidebarOpen || !isMobile) && <Sidebar />}
      </AnimatePresence>

      {/* Main chat area */}
      <ChatArea />

      {/* Settings drawer */}
      <AnimatePresence>
        {settingsOpen && (
          <SettingsDrawer onClose={handleCloseSettings} />
        )}
      </AnimatePresence>

      {/* Delete confirmation modal */}
      <AnimatePresence>
        {deleteModal && (
          <DeleteModal
            type={deleteModal.type}
            name={deleteModal.name}
            itemCount={deleteModal.itemCount}
            onConfirm={handleConfirmDelete}
            onCancel={handleCloseDeleteModal}
          />
        )}
      </AnimatePresence>

      {/* Builder discard confirmation modal */}
      <AnimatePresence>
        {builderDiscardModal && (
          <BuilderDiscardModal
            onConfirm={() => {
              builderDiscardModal.action();
              setBuilderDiscardModal(null);
            }}
            onCancel={() => setBuilderDiscardModal(null)}
          />
        )}
      </AnimatePresence>

      {/* Media upload error modal */}
      <AnimatePresence>
        {mediaError && (
          <MediaErrorModal
            error={mediaError}
            onDismiss={() => setMediaError(null)}
          />
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
