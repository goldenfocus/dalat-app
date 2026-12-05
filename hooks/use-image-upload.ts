"use client";

import { useState, useCallback } from "react";
import { uploadFile } from "@/lib/storage/client";
import { needsConversion } from "@/lib/media-utils";
import { convertHeicOnR2 } from "@/lib/media-conversion";

interface UseImageUploadOptions {
  initialImageUrl?: string | null;
  initialFile?: File | null;
  initialImageFit?: "cover" | "contain";
  initialFocalPoint?: string | null;
}

interface UseImageUploadReturn {
  imageUrl: string | null;
  setImageUrl: (url: string | null) => void;
  pendingFile: File | null;
  imageFit: "cover" | "contain";
  setImageFit: (fit: "cover" | "contain") => void;
  focalPoint: string | null;
  setFocalPoint: (point: string | null) => void;
  /** Handle image change from FlyerBuilder */
  handleImageChange: (url: string | null, file?: File) => void;
  /** Upload pending image to storage and return public URL */
  uploadImage: (eventId: string) => Promise<string | null>;
}

/**
 * Hook to manage image upload state and logic.
 * Handles file selection, base64 data URLs, and storage uploads via R2/presigned URLs.
 */
export function useImageUpload({
  initialImageUrl = null,
  initialFile = null,
  initialImageFit = "cover",
  initialFocalPoint = null,
}: UseImageUploadOptions = {}): UseImageUploadReturn {
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl);
  const [pendingFile, setPendingFile] = useState<File | null>(initialFile);
  const [imageFit, setImageFit] = useState<"cover" | "contain">(initialImageFit);
  const [focalPoint, setFocalPoint] = useState<string | null>(initialFocalPoint);

  const handleImageChange = useCallback((url: string | null, file?: File) => {
    setImageUrl(url);
    setPendingFile(file ?? null);
  }, []);

  const uploadImage = useCallback(async (eventId: string): Promise<string | null> => {
    // If we have a pending file, upload it
    if (pendingFile) {
      const ext = pendingFile.name.split(".").pop()?.toLowerCase() || "jpg";
      const fileName = `${eventId}/${Date.now()}.${ext}`;

      const result = await uploadFile("event-media", pendingFile, {
        filename: fileName,
      });

      // HEIC that couldn't be converted client-side: convert on R2 so the
      // stored cover URL is a browser-displayable JPEG, never a raw .heic
      if (needsConversion(pendingFile)) {
        const converted = await convertHeicOnR2("event-media", result.path);
        return converted.url;
      }

      return result.publicUrl;
    }

    // If imageUrl is a base64/data URL (from AI generation), upload it
    if (imageUrl?.startsWith("data:")) {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const ext = blob.type.split("/")[1] || "png";
      const fileName = `${eventId}/${Date.now()}.${ext}`;
      const file = new File([blob], `generated.${ext}`, { type: blob.type });

      const result = await uploadFile("event-media", file, {
        filename: fileName,
      });

      return result.publicUrl;
    }

    // Otherwise return the URL as-is (external URL or null)
    return imageUrl;
  }, [pendingFile, imageUrl]);

  return {
    imageUrl,
    setImageUrl,
    pendingFile,
    imageFit,
    setImageFit,
    focalPoint,
    setFocalPoint,
    handleImageChange,
    uploadImage,
  };
}
