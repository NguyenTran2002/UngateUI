import { validateImageFile, validateVideoFile, validateMediaFile } from "../imageResize";

function makeFile(type: string, size: number, name = "test"): File {
  // Create a File-like object with the specified type and size
  const buffer = new ArrayBuffer(size);
  return new File([buffer], name, { type });
}

const MB = 1024 * 1024;

describe("validateImageFile", () => {
  it("accepts JPEG", () => {
    expect(validateImageFile(makeFile("image/jpeg", 1 * MB))).toEqual({ valid: true });
  });

  it("accepts PNG", () => {
    expect(validateImageFile(makeFile("image/png", 1 * MB))).toEqual({ valid: true });
  });

  it("accepts WebP", () => {
    expect(validateImageFile(makeFile("image/webp", 1 * MB))).toEqual({ valid: true });
  });

  it("accepts GIF", () => {
    expect(validateImageFile(makeFile("image/gif", 1 * MB))).toEqual({ valid: true });
  });

  it("rejects application/pdf", () => {
    const result = validateImageFile(makeFile("application/pdf", 1 * MB));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Unsupported image type");
    expect(result.error).toContain("application/pdf");
  });

  it("rejects text/plain", () => {
    const result = validateImageFile(makeFile("text/plain", 1 * MB));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Unsupported image type");
  });

  it("rejects image/bmp", () => {
    const result = validateImageFile(makeFile("image/bmp", 1 * MB));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Unsupported image type");
  });

  it("rejects empty type", () => {
    const result = validateImageFile(makeFile("", 1 * MB));
    expect(result.valid).toBe(false);
  });

  it("accepts exactly 20MB", () => {
    expect(validateImageFile(makeFile("image/jpeg", 20 * MB))).toEqual({ valid: true });
  });

  it("rejects 20MB + 1 byte", () => {
    const result = validateImageFile(makeFile("image/jpeg", 20 * MB + 1));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("too large");
  });

  it("shows correct size in error for 25MB file", () => {
    const result = validateImageFile(makeFile("image/jpeg", 25 * MB));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("25.0MB");
  });
});

describe("validateVideoFile", () => {
  it("accepts video/mp4", () => {
    expect(validateVideoFile(makeFile("video/mp4", 1 * MB))).toEqual({ valid: true });
  });

  it("accepts video/webm", () => {
    expect(validateVideoFile(makeFile("video/webm", 1 * MB))).toEqual({ valid: true });
  });

  it("accepts video/quicktime", () => {
    expect(validateVideoFile(makeFile("video/quicktime", 1 * MB))).toEqual({ valid: true });
  });

  it("accepts video/avi", () => {
    expect(validateVideoFile(makeFile("video/avi", 1 * MB))).toEqual({ valid: true });
  });

  it("rejects video/mkv", () => {
    const result = validateVideoFile(makeFile("video/mkv", 1 * MB));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Unsupported video type");
  });

  it("accepts exactly 20MB", () => {
    expect(validateVideoFile(makeFile("video/mp4", 20 * MB))).toEqual({ valid: true });
  });

  it("rejects 20MB + 1 byte", () => {
    const result = validateVideoFile(makeFile("video/mp4", 20 * MB + 1));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("too large");
  });

  it("shows correct size in error for 35MB file", () => {
    const result = validateVideoFile(makeFile("video/mp4", 35 * MB));
    expect(result.valid).toBe(false);
    expect(result.error).toContain("35.0MB");
  });
});

describe("validateMediaFile", () => {
  it("routes video/mp4 as video", () => {
    const result = validateMediaFile(makeFile("video/mp4", 1 * MB));
    expect(result.isVideo).toBe(true);
    expect(result.valid).toBe(true);
  });

  it("routes image/jpeg as image", () => {
    const result = validateMediaFile(makeFile("image/jpeg", 1 * MB));
    expect(result.isVideo).toBe(false);
    expect(result.valid).toBe(true);
  });

  it("rejects video/mkv and marks as video", () => {
    const result = validateMediaFile(makeFile("video/mkv", 1 * MB));
    expect(result.isVideo).toBe(true);
    expect(result.valid).toBe(false);
  });

  it("rejects image/bmp and marks as image", () => {
    const result = validateMediaFile(makeFile("image/bmp", 1 * MB));
    expect(result.isVideo).toBe(false);
    expect(result.valid).toBe(false);
  });
});
