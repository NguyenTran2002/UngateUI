import {
  buildRejection,
  buildModelUnsupportedError,
  buildVideoStrippedError,
  buildProcessingFailedError,
} from "../mediaErrors";

function makeFile(type: string, size: number, name = "test.file"): File {
  const buffer = new ArrayBuffer(size);
  return new File([buffer], name, { type });
}

const MB = 1024 * 1024;

describe("buildRejection", () => {
  describe("image files", () => {
    it("returns null for valid JPEG", () => {
      expect(buildRejection(makeFile("image/jpeg", 1 * MB, "photo.jpg"), false)).toBeNull();
    });

    it("returns null for valid PNG", () => {
      expect(buildRejection(makeFile("image/png", 1 * MB, "image.png"), true)).toBeNull();
    });

    it("returns rejection for PDF when file upload not supported", () => {
      const result = buildRejection(makeFile("application/pdf", 1 * MB, "doc.pdf"), false, false);
      expect(result).not.toBeNull();
      expect(result!.fileName).toBe("doc.pdf");
      expect(result!.message).toContain("File attachments are not supported");
      expect(result!.suggestion).toContain("Gemini 3.1 Pro");
    });

    it("returns null for PDF when file upload supported", () => {
      expect(buildRejection(makeFile("application/pdf", 1 * MB, "doc.pdf"), false, true)).toBeNull();
    });

    it("returns rejection for oversized image with size suggestion", () => {
      const result = buildRejection(makeFile("image/jpeg", 25 * MB, "big.jpg"), false);
      expect(result).not.toBeNull();
      expect(result!.fileName).toBe("big.jpg");
      expect(result!.message).toContain("too large");
      expect(result!.suggestion).toContain("under 20MB");
    });
  });

  describe("video files", () => {
    it("returns rejection when supportsVideo is false", () => {
      const result = buildRejection(makeFile("video/mp4", 1 * MB, "clip.mp4"), false);
      expect(result).not.toBeNull();
      expect(result!.fileName).toBe("clip.mp4");
      expect(result!.message).toContain("Video is not supported");
      expect(result!.suggestion).toContain("Gemini 3.1 Pro");
    });

    it("returns null for valid MP4 when supportsVideo is true", () => {
      expect(buildRejection(makeFile("video/mp4", 1 * MB, "clip.mp4"), true)).toBeNull();
    });

    it("returns null for valid WebM when supportsVideo is true", () => {
      expect(buildRejection(makeFile("video/webm", 1 * MB, "clip.webm"), true)).toBeNull();
    });

    it("returns rejection for unsupported video format when supportsVideo is true", () => {
      const result = buildRejection(makeFile("video/mkv", 1 * MB, "movie.mkv"), true);
      expect(result).not.toBeNull();
      expect(result!.fileName).toBe("movie.mkv");
      expect(result!.message).toContain("Unsupported video type");
      expect(result!.suggestion).toContain("MP4, WebM, MOV");
    });

    it("returns rejection for oversized video when supportsVideo is true", () => {
      const result = buildRejection(makeFile("video/mp4", 25 * MB, "big.mp4"), true);
      expect(result).not.toBeNull();
      expect(result!.message).toContain("too large");
      expect(result!.suggestion).toContain("under 20MB");
    });
  });
});

describe("buildModelUnsupportedError", () => {
  it("includes model name in message", () => {
    const result = buildModelUnsupportedError("Venice");
    expect(result.errors[0].message).toContain("Venice");
  });

  it("has correct title", () => {
    expect(buildModelUnsupportedError("Venice").title).toBe("Model Doesn't Support Media");
  });

  it("suggests vision-capable models", () => {
    const result = buildModelUnsupportedError("Venice");
    expect(result.errors[0].suggestion).toContain("vision-capable model");
    expect(result.errors[0].suggestion).toContain("Gemma 3");
  });

  it("returns single error entry", () => {
    expect(buildModelUnsupportedError("Venice").errors).toHaveLength(1);
  });
});

describe("buildVideoStrippedError", () => {
  it("includes model name in message", () => {
    const result = buildVideoStrippedError("Gemma 3");
    expect(result.errors[0].message).toContain("Gemma 3");
  });

  it("has correct title", () => {
    expect(buildVideoStrippedError("Gemma 3").title).toBe("Video Attachments Removed");
  });

  it("suggests Gemini 3.1 Pro", () => {
    const result = buildVideoStrippedError("Gemma 3");
    expect(result.errors[0].suggestion).toContain("Gemini 3.1 Pro");
  });

  it("returns single error entry", () => {
    expect(buildVideoStrippedError("Gemma 3").errors).toHaveLength(1);
  });
});

describe("buildProcessingFailedError", () => {
  it("has correct title", () => {
    expect(buildProcessingFailedError().title).toBe("Media Processing Failed");
  });

  it("suggests trying different file", () => {
    const result = buildProcessingFailedError();
    expect(result.errors[0].suggestion).toContain("Try a different file");
  });

  it("returns single error entry", () => {
    expect(buildProcessingFailedError().errors).toHaveLength(1);
  });
});
