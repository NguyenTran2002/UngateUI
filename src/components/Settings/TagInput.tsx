import { useState, useCallback, useRef } from "react";
import { IconX, IconPlus } from "../Icons";

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  maxTags?: number;
}

export function TagInput({
  tags,
  onChange,
  placeholder = "Add tag...",
  maxTags = 16,
}: TagInputProps) {
  const [inputValue, setInputValue] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleAdd = useCallback(() => {
    const trimmed = inputValue.trim();
    if (trimmed && !tags.includes(trimmed) && tags.length < maxTags) {
      onChange([...tags, trimmed]);
      setInputValue("");
    }
    setIsAdding(false);
  }, [inputValue, tags, maxTags, onChange]);

  const handleRemove = useCallback(
    (tagToRemove: string) => {
      onChange(tags.filter((tag) => tag !== tagToRemove));
    },
    [tags, onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleAdd();
      } else if (e.key === "Escape") {
        setIsAdding(false);
        setInputValue("");
      }
    },
    [handleAdd]
  );

  const startAdding = useCallback(() => {
    setIsAdding(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  return (
    <div className="flex flex-wrap gap-2">
      {/* Existing tags */}
      {tags.map((tag) => (
        <div
          key={tag}
          className="flex items-center gap-1 px-2 py-1 bg-bg-tertiary border border-border text-xs text-text-secondary"
        >
          <span className="font-mono">{tag}</span>
          <button
            onClick={() => handleRemove(tag)}
            className="p-0.5 hover:text-status-error transition-colors"
          >
            <IconX className="w-3 h-3" />
          </button>
        </div>
      ))}

      {/* Add new tag */}
      {tags.length < maxTags && (
        <>
          {isAdding ? (
            <div className="flex items-center gap-1">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onBlur={handleAdd}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                className="input text-xs py-1 px-2 w-32"
                autoFocus
              />
            </div>
          ) : (
            <button
              onClick={startAdding}
              className="flex items-center gap-1 px-2 py-1 border border-dashed border-border text-xs text-text-muted hover:text-text-primary hover:border-text-muted transition-colors"
            >
              <IconPlus className="w-3 h-3" />
              <span>Add</span>
            </button>
          )}
        </>
      )}

      {/* Max tags warning */}
      {tags.length >= maxTags && (
        <span className="text-[length:var(--text-xs)] text-text-muted">
          Max {maxTags} sequences
        </span>
      )}
    </div>
  );
}
