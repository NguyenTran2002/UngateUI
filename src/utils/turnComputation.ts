// Per-message boundary computation for the Compact and Fork modal.
//
// Boundaries are message indices: a boundary at position `i` means
// "between message i-1 and message i". Valid range: 1..messageCount-1.
// Compaction requires at least 1 message in the middle, so head and tail
// boundaries must be different positions.
//
// Mirrors backend split_messages_by_index in services/compaction_service.py.

export interface BoundaryState {
  headBoundary: number | null;  // message index where head ends (exclusive)
  tailBoundary: number | null;  // message index where tail starts (inclusive)
}

// === Conversion helpers ===

/**
 * Convert boundary message indices to head_message_count / tail_message_count
 * values that the backend API expects.
 */
export function boundariesToCounts(
  messageCount: number,
  boundaries: BoundaryState,
): { headMessageCount: number; tailMessageCount: number } {
  return {
    headMessageCount: boundaries.headBoundary ?? 0,
    tailMessageCount: boundaries.tailBoundary !== null
      ? messageCount - boundaries.tailBoundary
      : 0,
  };
}

/**
 * Convert head_message_count / tail_message_count back to boundary message
 * indices. Used to pre-fill selection from existing modal values.
 */
export function countsToBoundaries(
  messageCount: number,
  headMessageCount: number,
  tailMessageCount: number,
): BoundaryState {
  return {
    headBoundary: headMessageCount > 0 ? headMessageCount : null,
    tailBoundary: tailMessageCount > 0 ? messageCount - tailMessageCount : null,
  };
}

// === Eligibility ===

/**
 * Determine which boundary positions are eligible for head and tail
 * independently. A position N means "between message N-1 and message N".
 * Valid range: 1..messageCount-1.
 *
 * Head eligible at pos: pos < tailBoundary (or no tail), leaving >= 1 middle.
 * Tail eligible at pos: pos > headBoundary (or no head), leaving >= 1 middle.
 * Active boundaries are always eligible (clicking them removes them).
 */
export function getEligibleBoundaryPositions(
  messageCount: number,
  boundaries: BoundaryState,
): { head: Set<number>; tail: Set<number> } {
  const eligibleHead = new Set<number>();
  const eligibleTail = new Set<number>();

  if (messageCount < 2) return { head: eligibleHead, tail: eligibleTail };

  const { headBoundary, tailBoundary } = boundaries;

  for (let pos = 1; pos < messageCount; pos++) {
    if (headBoundary === pos || pos < (tailBoundary ?? messageCount)) {
      eligibleHead.add(pos);
    }
    if (tailBoundary === pos || pos > (headBoundary ?? 0)) {
      eligibleTail.add(pos);
    }
  }

  return { head: eligibleHead, tail: eligibleTail };
}

// === Zone classification ===

/**
 * Determine which zone a message belongs to given current boundaries.
 * Returns null if no boundaries are set.
 */
export function getMessageZone(
  msgIndex: number,
  boundaries: BoundaryState,
  messageCount: number,
): "head" | "summarized" | "tail" | null {
  const { headBoundary, tailBoundary } = boundaries;
  if (headBoundary === null && tailBoundary === null) return null;

  const headEnd = headBoundary ?? 0;
  const tailStart = tailBoundary ?? messageCount;

  if (msgIndex < headEnd) return "head";
  if (msgIndex >= tailStart) return "tail";
  return "summarized";
}

// === State transitions ===

/**
 * Compute the next boundary state after a click at the given position.
 * Pure function — no React dependencies.
 */
export function computeNextBoundaryState(
  current: BoundaryState,
  position: number,
  type: "head" | "tail",
): BoundaryState {
  if (type === "head") {
    if (current.headBoundary === position) {
      return { ...current, headBoundary: null };
    }
    return { ...current, headBoundary: position };
  } else {
    if (current.tailBoundary === position) {
      return { ...current, tailBoundary: null };
    }
    return { ...current, tailBoundary: position };
  }
}

/**
 * Calculate the number of summarized messages given the current boundaries.
 */
export function getSummarizedMessageCount(
  messageCount: number,
  boundaries: BoundaryState,
): number {
  const headEnd = boundaries.headBoundary ?? 0;
  const tailStart = boundaries.tailBoundary ?? messageCount;
  return Math.max(0, tailStart - headEnd);
}
