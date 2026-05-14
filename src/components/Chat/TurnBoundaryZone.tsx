interface TurnBoundaryZoneProps {
  position: number;
  isHeadEligible: boolean;
  isTailEligible: boolean;
  isHeadActive: boolean;
  isTailActive: boolean;
  onClick: (position: number, type: "head" | "tail") => void;
}

export function TurnBoundaryZone({
  position,
  isHeadEligible,
  isTailEligible,
  isHeadActive,
  isTailActive,
  onClick,
}: TurnBoundaryZoneProps) {
  return (
    <div className="relative w-full flex items-center py-2">
      {/* Left line */}
      <div className="flex-1 h-px border-t border-dashed border-accent-cyan opacity-30" />

      {/* HEAD button */}
      <button
        type="button"
        disabled={!isHeadEligible}
        onClick={() => onClick(position, "head")}
        aria-label={isHeadActive ? "Remove head boundary" : "Set head boundary here"}
        className={`mx-3 px-2.5 py-0.5 text-[length:var(--text-xs)] uppercase tracking-widest font-medium whitespace-nowrap transition-opacity focus:outline-none
          ${isHeadActive
            ? "bg-[var(--accent-cyan-dim)] text-accent-cyan border border-[var(--accent-cyan-border)] cursor-pointer"
            : isHeadEligible
              ? "text-accent-cyan border border-dashed border-[var(--accent-cyan-border)] opacity-30 hover:opacity-100 cursor-pointer"
              : "text-text-muted border border-dashed border-border opacity-20 cursor-not-allowed"
          }`}
      >
        {isHeadActive ? "HEAD — kept above" : "SET HEAD"}
      </button>

      {/* Middle line */}
      <div className="flex-[2] h-px border-t border-dashed border-accent-cyan opacity-20" />

      {/* TAIL button */}
      <button
        type="button"
        disabled={!isTailEligible}
        onClick={() => onClick(position, "tail")}
        aria-label={isTailActive ? "Remove tail boundary" : "Set tail boundary here"}
        className={`mx-3 px-2.5 py-0.5 text-[length:var(--text-xs)] uppercase tracking-widest font-medium whitespace-nowrap transition-opacity focus:outline-none
          ${isTailActive
            ? "bg-[var(--accent-cyan-dim)] text-accent-cyan border border-[var(--accent-cyan-border)] cursor-pointer"
            : isTailEligible
              ? "text-accent-cyan border border-dashed border-[var(--accent-cyan-border)] opacity-30 hover:opacity-100 cursor-pointer"
              : "text-text-muted border border-dashed border-border opacity-20 cursor-not-allowed"
          }`}
      >
        {isTailActive ? "TAIL — kept below" : "SET TAIL"}
      </button>

      {/* Right line */}
      <div className="flex-1 h-px border-t border-dashed border-accent-cyan opacity-30" />
    </div>
  );
}
