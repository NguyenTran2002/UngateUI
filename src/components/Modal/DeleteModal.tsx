import { motion } from "framer-motion";
import { IconAlertTriangle } from "../Icons";

interface DeleteModalProps {
  type: "conversation" | "folder" | "message_pair" | "message";
  name?: string;
  itemCount?: number;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteModal({
  type,
  name,
  itemCount,
  onConfirm,
  onCancel,
}: DeleteModalProps) {
  const getTitle = () => {
    switch (type) {
      case "folder":
        return "Delete Folder?";
      case "message_pair":
        return "Delete Messages?";
      case "message":
        return "Delete Message?";
      default:
        return "Delete Conversation?";
    }
  };

  const getMessage = () => {
    switch (type) {
      case "folder":
        return itemCount && itemCount > 0
          ? `This will delete "${name}" and all ${itemCount} conversation${itemCount > 1 ? "s" : ""} inside it.`
          : `This will delete the folder "${name}".`;
      case "message_pair":
        return "This will delete the last message exchange (your message and the assistant's response).";
      case "message":
        return "This will delete this message from the conversation.";
      default:
        return `This will permanently delete "${name}".`;
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 bg-black/60 z-50"
        onClick={onCancel}
      />

      {/* Modal */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      >
        <div
          className="bg-bg-secondary border border-border w-full max-w-[calc(100vw-1.5rem)] sm:max-w-md"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center gap-3 px-6 py-4 border-b border-border">
            <IconAlertTriangle className="w-5 h-5 text-status-error" />
            <h2 className="text-sm font-semibold text-text-primary">
              {getTitle()}
            </h2>
          </div>

          {/* Content */}
          <div className="px-6 py-4">
            <p className="text-sm text-text-secondary leading-relaxed">
              {getMessage()}
            </p>
            <p className="text-xs text-text-muted mt-2">
              This action cannot be undone.
            </p>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-border bg-bg-tertiary">
            <button onClick={onCancel} className="btn py-2 px-4">
              Cancel
            </button>
            <button onClick={onConfirm} className="btn btn-danger py-2 px-4">
              Delete
            </button>
          </div>
        </div>
      </motion.div>
    </>
  );
}
