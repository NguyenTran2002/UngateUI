import { MediaErrorState } from "../types";
import { validateImageFile, validateVideoFile, isFileType, validateFile } from "./imageResize";

export interface MediaErrorItem {
  fileName?: string;
  message: string;
  suggestion: string;
}

/**
 * Build a rejection for a single file, or return null if the file is valid.
 */
export function buildRejection(file: File, supportsVideo: boolean, supportsFileUpload: boolean = false): MediaErrorItem | null {
  if (file.type.startsWith("video/")) {
    if (!supportsVideo) {
      return {
        fileName: file.name,
        message: "Video is not supported by this model.",
        suggestion: "Switch to Gemini 3.1 Pro for video support, or use an image instead.",
      };
    }
    const validation = validateVideoFile(file);
    if (!validation.valid) {
      return {
        fileName: file.name,
        message: validation.error!,
        suggestion: validation.error!.includes("too large")
          ? "Reduce the file size to under 20MB."
          : "Use a supported format: MP4, WebM, MOV, AVI, FLV, MPEG, WMV, or 3GPP.",
      };
    }
    return null;
  }

  if (file.type.startsWith("image/")) {
    const validation = validateImageFile(file);
    if (!validation.valid) {
      return {
        fileName: file.name,
        message: validation.error!,
        suggestion: validation.error!.includes("too large")
          ? "Reduce the file size to under 20MB."
          : "Use a supported format: JPG, PNG, WebP, or GIF.",
      };
    }
    return null;
  }

  // General file attachment
  if (isFileType(file)) {
    if (!supportsFileUpload) {
      return {
        fileName: file.name,
        message: "File attachments are not supported by this model.",
        suggestion: "Switch to Gemini 3.1 Pro for file attachment support.",
      };
    }
    const validation = validateFile(file);
    if (!validation.valid) {
      return {
        fileName: file.name,
        message: validation.error!,
        suggestion: "Reduce the file size to under 50MB.",
      };
    }
    return null;
  }

  // Unknown file type
  return {
    fileName: file.name,
    message: `Unsupported file type: ${file.type || file.name}.`,
    suggestion: "Use a supported format: images (JPG, PNG, WebP, GIF), videos (MP4, WebM, MOV), or files (PDF, TXT, code, audio).",
  };
}

/**
 * Error state for when the model doesn't support images/video at all.
 */
export function buildModelUnsupportedError(modelName: string): MediaErrorState {
  return {
    title: "Model Doesn't Support Media",
    errors: [{
      message: `${modelName} does not accept image or video inputs.`,
      suggestion: "Switch to a vision-capable model (Gemma 3, Kimi K2.5, or Gemini 3.1 Pro) to use media attachments.",
    }],
  };
}

/**
 * Error state for when video attachments are auto-removed on model switch.
 */
export function buildVideoStrippedError(modelName: string): MediaErrorState {
  return {
    title: "Video Attachments Removed",
    errors: [{
      message: `Video attachments were removed because ${modelName} does not support video.`,
      suggestion: "Switch to Gemini 3.1 Pro if you need video support.",
    }],
  };
}

/**
 * Error state for when file attachments are auto-removed on model switch.
 */
export function buildFileStrippedError(modelName: string): MediaErrorState {
  return {
    title: "File Attachments Removed",
    errors: [{
      message: `File attachments were removed because ${modelName} does not support file uploads.`,
      suggestion: "Switch to Gemini 3.1 Pro if you need file attachment support.",
    }],
  };
}

/**
 * Error state for when media processing fails unexpectedly.
 */
export function buildProcessingFailedError(): MediaErrorState {
  return {
    title: "Media Processing Failed",
    errors: [{
      message: "An unexpected error occurred while processing your file.",
      suggestion: "Try a different file, or convert it to JPG/PNG before uploading.",
    }],
  };
}
