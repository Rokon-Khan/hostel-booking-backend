import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import multer from "multer";
import { Readable } from "stream";
import config from "../../config";

cloudinary.config({
  cloud_name: config.cloudinary.cloud_name,
  api_key: config.cloudinary.api_key,
  api_secret: config.cloudinary.api_secret,
});

const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are allowed."));
      return;
    }
    cb(null, true);
  },
});

export function extractCloudinaryPublicId(url: string): string | null {
  if (!url || !url.includes("res.cloudinary.com")) return null;
  try {
    const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

async function deleteFromCloudinary(
  publicId: string,
  resourceType: "image" | "raw" | "video" = "image",
): Promise<void> {
  if (!publicId || !config.cloudinary.cloud_name) return;
  await cloudinary.uploader
    .destroy(publicId, { resource_type: resourceType })
    .catch(() => undefined);
}

async function uploadToCloudinary(
  file: Express.Multer.File,
  options: {
    folder?: string;
    oldImageUrl?: string | null;
    publicId?: string;
  } = {},
): Promise<UploadApiResponse> {
  if (!config.cloudinary.cloud_name || !config.cloudinary.api_key) {
    throw new Error("Cloudinary credentials are not configured.");
  }

  if (options.oldImageUrl) {
    const oldPublicId = extractCloudinaryPublicId(options.oldImageUrl);
    if (oldPublicId) {
      await deleteFromCloudinary(oldPublicId, "image");
    }
  }

  const folder = options.folder || "thikana/uploads";
  const safeBase = file.originalname
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 40);
  const publicId = options.publicId || `${safeBase}-${Date.now()}`;

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (error, result) => {
        if (error || !result) {
          return reject(error || new Error("Cloudinary upload failed."));
        }
        resolve(result);
      },
    );

    Readable.from(file.buffer).pipe(uploadStream);
  });
}

async function uploadBufferToCloudinary(
  buffer: Buffer,
  options: {
    folder: string;
    publicId: string;
    resourceType?: "image" | "raw" | "auto";
    format?: string;
  },
): Promise<UploadApiResponse> {
  if (!config.cloudinary.cloud_name || !config.cloudinary.api_key) {
    throw new Error("Cloudinary credentials are not configured.");
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: options.folder,
        public_id: options.publicId,
        resource_type: options.resourceType ?? "auto",
        format: options.format,
      },
      (error, result) => {
        if (error || !result) {
          return reject(error || new Error("Cloudinary upload failed."));
        }
        resolve(result);
      },
    );

    Readable.from(buffer).pipe(uploadStream);
  });
}

export const fileUploader = {
  upload,
  uploadToCloudinary,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
  extractCloudinaryPublicId,
};
