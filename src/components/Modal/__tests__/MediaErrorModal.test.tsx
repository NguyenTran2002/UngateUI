import { render, screen, fireEvent } from "@testing-library/react";
import { MediaErrorModal } from "../MediaErrorModal";

// Mock framer-motion to avoid animation issues in tests
vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => {
      const filteredProps: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(props)) {
        if (!["initial", "animate", "exit", "transition"].includes(key)) {
          filteredProps[key] = value;
        }
      }
      return <div {...filteredProps}>{children}</div>;
    },
  },
  AnimatePresence: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));

describe("MediaErrorModal", () => {
  const defaultError = {
    title: "File Not Accepted",
    errors: [
      {
        fileName: "document.pdf",
        message: "Unsupported image type: application/pdf. Use JPG, PNG, WebP, or GIF.",
        suggestion: "Use a supported format: JPG, PNG, WebP, or GIF.",
      },
    ],
  };

  describe("rendering", () => {
    it("renders the title", () => {
      render(<MediaErrorModal error={defaultError} onDismiss={() => {}} />);
      expect(screen.getByText("File Not Accepted")).toBeInTheDocument();
    });

    it("renders single error message", () => {
      render(<MediaErrorModal error={defaultError} onDismiss={() => {}} />);
      expect(screen.getByText(/Unsupported image type/)).toBeInTheDocument();
    });

    it("renders single error suggestion", () => {
      render(<MediaErrorModal error={defaultError} onDismiss={() => {}} />);
      expect(screen.getByText("Use a supported format: JPG, PNG, WebP, or GIF.")).toBeInTheDocument();
    });

    it("renders file name when provided", () => {
      render(<MediaErrorModal error={defaultError} onDismiss={() => {}} />);
      expect(screen.getByText("document.pdf")).toBeInTheDocument();
    });

    it("does not render file name when absent", () => {
      const error = {
        title: "Model Doesn't Support Media",
        errors: [{ message: "Venice does not accept inputs.", suggestion: "Switch models." }],
      };
      render(<MediaErrorModal error={error} onDismiss={() => {}} />);
      expect(screen.queryByText("document.pdf")).not.toBeInTheDocument();
    });

    it("renders multiple errors as a list", () => {
      const error = {
        title: "File Not Accepted",
        errors: [
          { fileName: "doc.pdf", message: "Unsupported type", suggestion: "Use JPG" },
          { fileName: "big.jpg", message: "Too large", suggestion: "Reduce size" },
          { fileName: "clip.mkv", message: "Unsupported video", suggestion: "Use MP4" },
        ],
      };
      render(<MediaErrorModal error={error} onDismiss={() => {}} />);
      expect(screen.getByText("doc.pdf")).toBeInTheDocument();
      expect(screen.getByText("big.jpg")).toBeInTheDocument();
      expect(screen.getByText("clip.mkv")).toBeInTheDocument();
      expect(screen.getByText("Unsupported type")).toBeInTheDocument();
      expect(screen.getByText("Too large")).toBeInTheDocument();
      expect(screen.getByText("Unsupported video")).toBeInTheDocument();
    });

    it("renders Dismiss button", () => {
      render(<MediaErrorModal error={defaultError} onDismiss={() => {}} />);
      expect(screen.getByTestId("media-error-dismiss")).toBeInTheDocument();
      expect(screen.getByTestId("media-error-dismiss")).toHaveTextContent("Dismiss");
    });
  });

  describe("interaction", () => {
    it("calls onDismiss when Dismiss button is clicked", () => {
      const onDismiss = vi.fn();
      render(<MediaErrorModal error={defaultError} onDismiss={onDismiss} />);
      fireEvent.click(screen.getByTestId("media-error-dismiss"));
      expect(onDismiss).toHaveBeenCalledOnce();
    });

    it("calls onDismiss when backdrop is clicked", () => {
      const onDismiss = vi.fn();
      render(<MediaErrorModal error={defaultError} onDismiss={onDismiss} />);
      fireEvent.click(screen.getByTestId("media-error-backdrop"));
      expect(onDismiss).toHaveBeenCalledOnce();
    });

    it("calls onDismiss when close button is clicked", () => {
      const onDismiss = vi.fn();
      render(<MediaErrorModal error={defaultError} onDismiss={onDismiss} />);
      fireEvent.click(screen.getByTestId("media-error-close"));
      expect(onDismiss).toHaveBeenCalledOnce();
    });

    it("does NOT call onDismiss when modal content is clicked", () => {
      const onDismiss = vi.fn();
      render(<MediaErrorModal error={defaultError} onDismiss={onDismiss} />);
      fireEvent.click(screen.getByTestId("media-error-content"));
      expect(onDismiss).not.toHaveBeenCalled();
    });
  });
});
