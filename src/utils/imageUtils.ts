import { ImageAttachment } from "../types";

export function getImageSrc(img: ImageAttachment): string {
  // For videos, prefer thumbnail for static display
  if (img.type === "video" && img.thumbnail) {
    return `data:image/jpeg;base64,${img.thumbnail}`;
  }
  if (img.url) return img.url;
  if (img.file_id) return `/api/images/${img.file_id}`;
  if (img.data) return `data:${img.media_type};base64,${img.data}`;
  return "";
}

export function getVideoSrc(img: ImageAttachment): string {
  if (img.url) return img.url;
  if (img.file_id) return `/api/images/${img.file_id}`;
  if (img.data) return `data:${img.media_type};base64,${img.data}`;
  return "";
}

export function getFileSrc(img: ImageAttachment): string {
  if (img.url) return img.url;
  if (img.file_id) return `/api/images/${img.file_id}`;
  if (img.data) return `data:${img.media_type};base64,${img.data}`;
  return "";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getFileCategory(filename: string): "document" | "audio" | "code" {
  const ext = filename.lastIndexOf(".") >= 0 ? filename.slice(filename.lastIndexOf(".")).toLowerCase() : "";
  const audioExts = [".mp3", ".wav", ".flac", ".ogg", ".aac", ".opus"];
  const codeExts = [
    ".py", ".js", ".ts", ".tsx", ".jsx", ".css", ".json",
    ".yaml", ".yml", ".toml", ".sh", ".sql", ".go", ".rs",
    ".java", ".c", ".cpp", ".h", ".rb", ".php",
  ];
  if (audioExts.includes(ext)) return "audio";
  if (codeExts.includes(ext)) return "code";
  return "document";
}

export async function downloadFile(img: ImageAttachment): Promise<void> {
  const src = getFileSrc(img);
  if (!src) return;

  try {
    const response = await fetch(src);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = img.filename || "download";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch (err) {
    console.error("Failed to download file:", err);
  }
}
