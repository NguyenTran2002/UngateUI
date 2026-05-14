import { render, fireEvent } from "@testing-library/react";
import { MessageList } from "../MessageList";

// Mock framer-motion
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => {
      const filteredProps: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(props)) {
        if (!["initial", "animate", "exit", "transition", "layout"].includes(key)) {
          filteredProps[key] = value;
        }
      }
      return <div {...filteredProps}>{children}</div>;
    },
  },
  AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));

// Mock the Message component since we only care about MessageList's drop behavior
vi.mock("../Message", () => ({
  Message: () => <div data-testid="mock-message" />,
}));

// Mock AppContext for Message component
vi.mock("../../../contexts/AppContext", () => ({
  useApp: () => ({
    messages: [],
    settings: { model_id: "test" },
    getModelInfo: () => ({ short_name: "Test", supports_vision: false, supports_video: false }),
    setMediaError: vi.fn(),
    setDeleteModal: vi.fn(),
    currentConversation: null,
    editMessage: vi.fn(),
    editAssistantMessage: vi.fn(),
    regenerateResponse: vi.fn(),
  }),
}));

const defaultProps = {
  messages: [],
  streamingContent: "",
  streamingReasoning: "",
  isStreaming: false,
  isReasoning: false,
  isSearching: false,
  searchStatus: null as 'generating_queries' | 'fetching_results' | null,
  searchQueryCount: null,
  streamingConversationId: null,
  currentConversationId: null,
  supportsVision: true,
  supportsVideo: false,
  supportsFileUpload: false,
  onMediaError: vi.fn(),
  modelShortName: "Gemma 3",
};

function createDropEvent(files: File[]) {
  const dataTransfer = {
    files,
    types: ["Files"],
    items: files.map(f => ({ kind: "file", type: f.type, getAsFile: () => f })),
  };
  return { dataTransfer, preventDefault: vi.fn(), stopPropagation: vi.fn() };
}

function makeFile(type: string, name = "test"): File {
  return new File(["content"], name, { type });
}

describe("MessageList drop zone", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("dispatches imageFilesDropped event for image files on vision model", () => {
    const eventSpy = vi.fn();
    window.addEventListener("imageFilesDropped", eventSpy);

    const { container } = render(<MessageList {...defaultProps} supportsVision={true} />);
    const dropZone = container.firstChild as HTMLElement;

    const dropEvent = createDropEvent([makeFile("image/jpeg", "photo.jpg")]);
    fireEvent.drop(dropZone, dropEvent);

    expect(eventSpy).toHaveBeenCalled();
    expect(defaultProps.onMediaError).not.toHaveBeenCalled();

    window.removeEventListener("imageFilesDropped", eventSpy);
  });

  it("calls onMediaError when dropping media on non-vision model", () => {
    const onMediaError = vi.fn();
    const { container } = render(
      <MessageList
        {...defaultProps}
        supportsVision={false}
        supportsVideo={false}
        onMediaError={onMediaError}
        modelShortName="Venice"
      />
    );
    const dropZone = container.firstChild as HTMLElement;

    const dropEvent = createDropEvent([makeFile("image/jpeg", "photo.jpg")]);
    fireEvent.drop(dropZone, dropEvent);

    expect(onMediaError).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Model Doesn't Support Media",
        errors: expect.arrayContaining([
          expect.objectContaining({
            message: expect.stringContaining("Venice"),
          }),
        ]),
      })
    );
  });

  it("does nothing for non-media file drops", () => {
    const eventSpy = vi.fn();
    window.addEventListener("imageFilesDropped", eventSpy);
    const onMediaError = vi.fn();

    const { container } = render(
      <MessageList {...defaultProps} onMediaError={onMediaError} />
    );
    const dropZone = container.firstChild as HTMLElement;

    const dropEvent = createDropEvent([makeFile("text/plain", "readme.txt")]);
    fireEvent.drop(dropZone, dropEvent);

    expect(eventSpy).not.toHaveBeenCalled();
    expect(onMediaError).not.toHaveBeenCalled();

    window.removeEventListener("imageFilesDropped", eventSpy);
  });

  it("dispatches event with video+image files on vision+video model", () => {
    const eventSpy = vi.fn();
    window.addEventListener("imageFilesDropped", eventSpy);

    const { container } = render(
      <MessageList {...defaultProps} supportsVision={true} supportsVideo={true} />
    );
    const dropZone = container.firstChild as HTMLElement;

    const dropEvent = createDropEvent([
      makeFile("image/jpeg", "photo.jpg"),
      makeFile("video/mp4", "clip.mp4"),
    ]);
    fireEvent.drop(dropZone, dropEvent);

    expect(eventSpy).toHaveBeenCalled();
    const customEvent = eventSpy.mock.calls[0][0] as CustomEvent<File[]>;
    expect(customEvent.detail).toHaveLength(2);

    window.removeEventListener("imageFilesDropped", eventSpy);
  });

  it("shows 'Drop media to attach' text for video-capable models", () => {
    const { container } = render(
      <MessageList {...defaultProps} supportsVision={true} supportsVideo={true} />
    );
    const dropZone = container.firstChild as HTMLElement;

    // Trigger drag enter to show overlay
    fireEvent.dragEnter(dropZone, {
      dataTransfer: { types: ["Files"] },
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    });

    expect(container.textContent).toContain("Drop media to attach");
  });

  it("shows 'Drop images to attach' text for vision-only models", () => {
    const { container } = render(
      <MessageList {...defaultProps} supportsVision={true} supportsVideo={false} />
    );
    const dropZone = container.firstChild as HTMLElement;

    fireEvent.dragEnter(dropZone, {
      dataTransfer: { types: ["Files"] },
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    });

    expect(container.textContent).toContain("Drop images to attach");
  });
});
