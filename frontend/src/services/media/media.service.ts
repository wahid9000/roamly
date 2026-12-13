import { api } from "@/lib/api";

type CloudinaryConfig = {
  cloud_name: string;
  api_key: string;
  timestamp: number;
  signature: string;
  folder: string;
};

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) {
    throw new Error("Choose an image smaller than 10 MB.");
  }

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
