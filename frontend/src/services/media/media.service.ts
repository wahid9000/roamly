import { api } from "@/lib/api";

type CloudinaryConfig = {
  cloud_name: string;
  api_key: string;
  timestamp: number;
  signature: string;
  folder: string;
};

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function validateImageFile(file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Choose a JPEG, PNG, GIF, WebP, or AVIF image.");
  }
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error("The image must be 10 MB or smaller and cannot be empty.");
  }
}

export async function uploadImage(file: File): Promise<string> {
  validateImageFile(file);
  const config = await api<CloudinaryConfig>("/integrations/cloudinary/config");
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", config.api_key);
  form.append("timestamp", String(config.timestamp));
  form.append("folder", config.folder);
  form.append("signature", config.signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloud_name}/image/upload`,
    { method: "POST", body: form },
  );
  const result = await response.json() as { secure_url?: string; error?: { message?: string } };
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message ?? "The image could not be uploaded.");
  }
  return result.secure_url;
}
