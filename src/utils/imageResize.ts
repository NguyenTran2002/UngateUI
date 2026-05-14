import { ImageAttachment } from "../types";

const MAX_DIMENSION = 2048;
const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB
const JPEG_QUALITY = 0.85;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_RAW_SIZE = 20 * 1024 * 1024; // 20MB

// File attachment constants
export const ALLOWED_FILE_EXTENSIONS = [
  ".pdf", ".txt", ".csv", ".html", ".xml", ".rtf", ".md",
  ".mp3", ".wav", ".flac", ".ogg", ".aac", ".opus",
  ".py", ".js", ".ts", ".tsx", ".jsx", ".css", ".json",
  ".yaml", ".yml", ".toml", ".sh", ".sql", ".go", ".rs",
  ".java", ".c", ".cpp", ".h", ".rb", ".php",
];

const TEXT_PREVIEWABLE_EXTENSIONS = [
  ".txt", ".csv", ".md",
  ".py", ".js", ".ts", ".tsx", ".jsx", ".css", ".json",
  ".yaml", ".yml", ".toml", ".sh", ".sql", ".go", ".rs",
  ".java", ".c", ".cpp", ".h", ".rb", ".php",
];

const MAX_FILE_UPLOAD_SIZE = 50 * 1024 * 1024; // 50MB
const TEXT_PREVIEW_LIMIT = 5000; // chars

// Extension to MIME type mapping (browsers report "" or "text/plain" for many code files)
const EXTENSION_MIME_MAP: Record<string, string> = {
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".html": "text/html",
  ".xml": "text/xml",
  ".rtf": "application/rtf",
  ".md": "text/markdown",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".aac": "audio/aac",
  ".opus": "audio/opus",
  ".py": "text/x-python",
  ".js": "text/javascript",
  ".ts": "text/x-typescript",
  ".tsx": "text/x-typescript",
  ".jsx": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".yaml": "text/yaml",
  ".yml": "text/yaml",
  ".toml": "text/plain",
  ".sh": "text/x-shellscript",
  ".sql": "text/x-sql",
  ".go": "text/x-go",
  ".rs": "text/x-rust",
  ".java": "text/x-java",
  ".c": "text/x-c",
  ".cpp": "text/x-c++",
  ".h": "text/x-c",
  ".rb": "text/x-ruby",
  ".php": "text/x-php",
};

// Video constants
const ALLOWED_VIDEO_TYPES = [
  "video/mp4", "video/webm", "video/quicktime", "video/avi",
  "video/x-flv", "video/mpeg", "video/mpg", "video/wmv", "video/3gpp",
];
const MAX_VIDEO_SIZE = 20 * 1024 * 1024; // 20MB (Vertex AI inline data limit)

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { valid: false, error: `Unsupported image type: ${file.type}. Use JPG, PNG, WebP, or GIF.` };
  }
  if (file.size > MAX_RAW_SIZE) {
    return { valid: false, error: `Image too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 20MB.` };
  }
  return { valid: true };
}

export function validateVideoFile(file: File): { valid: boolean; error?: string } {
  if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
    return { valid: false, error: `Unsupported video type: ${file.type}. Use MP4, WebM, MOV, AVI, or other supported formats.` };
  }
  if (file.size > MAX_VIDEO_SIZE) {
    return { valid: false, error: `Video too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 20MB.` };
  }
  return { valid: true };
}

export function validateMediaFile(file: File): { valid: boolean; error?: string; isVideo: boolean } {
  if (file.type.startsWith("video/")) {
    return { ...validateVideoFile(file), isVideo: true };
  }
  return { ...validateImageFile(file), isVideo: false };
}

export function processImageFile(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        const needsResize =
          width > MAX_DIMENSION ||
          height > MAX_DIMENSION ||
          file.size > MAX_FILE_SIZE;

        if (needsResize) {
          // Scale down to fit within MAX_DIMENSION
          if (width > height) {
            if (width > MAX_DIMENSION) {
              height = Math.round(height * (MAX_DIMENSION / width));
              width = MAX_DIMENSION;
            }
          } else {
            if (height > MAX_DIMENSION) {
              width = Math.round(width * (MAX_DIMENSION / height));
              height = MAX_DIMENSION;
            }
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Failed to get canvas context"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        // Always export as JPEG for consistent smaller size
        const dataUrl = canvas.toDataURL("image/jpeg", JPEG_QUALITY);
        const base64 = dataUrl.split(",")[1];

        resolve({
          data: base64,
          media_type: "image/jpeg",
          width,
          height,
        });
      };
      img.onerror = () => reject(new Error("Failed to load image"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export function processVideoFile(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;

    const objectUrl = URL.createObjectURL(file);

    video.onloadedmetadata = () => {
      // Seek to 1 second (or 0 if shorter) to extract a thumbnail frame
      video.currentTime = Math.min(1, video.duration);
    };

    video.onseeked = () => {
      // Extract frame as thumbnail
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 160 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Failed to get canvas context"));
        return;
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const thumbnailDataUrl = canvas.toDataURL("image/jpeg", 0.7);
      const thumbnailBase64 = thumbnailDataUrl.split(",")[1];

      // Read the video file as base64
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.split(",")[1];
        URL.revokeObjectURL(objectUrl);

        resolve({
          data: base64,
          media_type: file.type,
          width: video.videoWidth,
          height: video.videoHeight,
          type: "video",
          duration: video.duration,
          thumbnail: thumbnailBase64,
        });
      };
      reader.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Failed to read video file"));
      };
      reader.readAsDataURL(file);
    };

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load video"));
    };

    video.src = objectUrl;
  });
}

function getFileExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot).toLowerCase() : "";
}

export function getFileMimeType(file: File): string {
  const ext = getFileExtension(file.name);
  return EXTENSION_MIME_MAP[ext] || file.type || "application/octet-stream";
}

export function isFileType(file: File): boolean {
  const ext = getFileExtension(file.name);
  return ALLOWED_FILE_EXTENSIONS.includes(ext);
}

export function isTextPreviewable(filename: string): boolean {
  const ext = getFileExtension(filename);
  return TEXT_PREVIEWABLE_EXTENSIONS.includes(ext);
}

export function validateFile(file: File): { valid: boolean; error?: string } {
  if (!isFileType(file)) {
    return { valid: false, error: `Unsupported file type: ${file.name}. See supported formats.` };
  }
  if (file.size > MAX_FILE_UPLOAD_SIZE) {
    return { valid: false, error: `File too large (${(file.size / 1024 / 1024).toFixed(1)}MB). Maximum is 50MB.` };
  }
  return { valid: true };
}

export function processFile(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const mimeType = getFileMimeType(file);
    const shouldPreview = isTextPreviewable(file.name);

    // Read file as base64
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.split(",")[1];

      if (shouldPreview) {
        // Also read first N chars as text for preview
        const textReader = new FileReader();
        textReader.onload = () => {
          const fullText = textReader.result as string;
          const preview = fullText.length > TEXT_PREVIEW_LIMIT
            ? fullText.slice(0, TEXT_PREVIEW_LIMIT)
            : fullText;
          resolve({
            data: base64,
            media_type: mimeType,
            width: 0,
            height: 0,
            type: "file",
            filename: file.name,
            file_size: file.size,
            text_preview: preview,
          });
        };
        textReader.onerror = () => {
          // Text preview failed, still proceed without it
          resolve({
            data: base64,
            media_type: mimeType,
            width: 0,
            height: 0,
            type: "file",
            filename: file.name,
            file_size: file.size,
          });
        };
        textReader.readAsText(file);
      } else {
        resolve({
          data: base64,
          media_type: mimeType,
          width: 0,
          height: 0,
          type: "file",
          filename: file.name,
          file_size: file.size,
        });
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}
