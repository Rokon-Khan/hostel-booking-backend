import { z } from "zod";

// Image upload validation schemas
export const uploadUserAvatarSchema = z.object({
  userId: z.coerce.number().int().positive({
    message: "User ID must be a positive integer",
  }),
});

export const uploadProductImageSchema = z.object({
  productId: z.coerce.number().int().positive({
    message: "Product ID must be a positive integer",
  }),
});

export const uploadServiceHeroSchema = z.object({
  serviceId: z.coerce.number().int().positive({
    message: "Service ID must be a positive integer",
  }),
});

export const uploadApplicationImageSchema = z.object({
  imageType: z.enum(["banner", "hero", "logo", "thumbnail", "profile"], {
    message:
      "Image type must be one of: banner, hero, logo, thumbnail, profile",
  }),
});

export const uploadGalleryImagesSchema = z.object({
  galleryId: z.coerce.number().int().positive({
    message: "Gallery ID must be a positive integer",
  }),
});

export const uploadBookingJobImagesSchema = z.object({
  bookingId: z.coerce.number().int().positive({
    message: "Booking ID must be a positive integer",
  }),
});

export const uploadBlogPostImageSchema = z.object({
  blogPostId: z.coerce.number().int().positive({
    message: "Blog Post ID must be a positive integer",
  }),
});

export const uploadBookingImageSchema = z.object({
  bookingId: z.coerce.number().int().positive({
    message: "Booking ID must be a positive integer",
  }),
});

// Public ID parameter validation
export const publicIdParamSchema = z.object({
  publicId: z
    .string()
    .trim()
    .min(1, "Public ID is required")
    .max(200, "Public ID cannot exceed 200 characters"),
});

// Image list query parameters schema
export const imageListQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1).optional(),
  limit: z.coerce.number().int().positive().max(100).default(10).optional(),
  search: z
    .string()
    .trim()
    .min(2, "Search term must be at least 2 characters long")
    .max(100, "Search term cannot exceed 100 characters")
    .optional(),
  folder: z
    .string()
    .trim()
    .min(1, "Folder cannot be empty")
    .max(100, "Folder cannot exceed 100 characters")
    .optional(),
  resource_type: z
    .enum(["image", "video", "raw", "auto"])
    .default("image")
    .optional(),
});

// Signed upload URL generation schema
export const signedUploadUrlSchema = z.object({
  folder: z
    .string()
    .trim()
    .min(1, "Folder cannot be empty")
    .max(100, "Folder cannot exceed 100 characters")
    .optional(),
  public_id: z
    .string()
    .trim()
    .min(1, "Public ID cannot be empty")
    .max(200, "Public ID cannot exceed 200 characters")
    .optional(),
  resource_type: z
    .enum(["image", "video", "raw", "auto"])
    .default("image")
    .optional(),
  format: z
    .enum(["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "tiff"])
    .optional(),
  quality: z
    .union([
      z.enum(["auto", "auto:best", "auto:good", "auto:eco", "auto:low"]),
      z.number().int().min(1).max(100),
    ])
    .optional(),
  width: z
    .number()
    .int()
    .positive()
    .max(5000, "Width cannot exceed 5000 pixels")
    .optional(),
  height: z
    .number()
    .int()
    .positive()
    .max(5000, "Height cannot exceed 5000 pixels")
    .optional(),
  crop: z
    .enum([
      "scale",
      "fit",
      "limit",
      "mfit",
      "fill",
      "lfill",
      "pad",
      "lpad",
      "mpad",
      "crop",
      "thumb",
      "imagga_crop",
      "imagga_scale",
    ])
    .optional(),
});

// Image optimization query schema
export const imageOptimizationSchema = z.object({
  publicId: z.string().min(1, "Public ID is required"),
  width: z.coerce
    .number()
    .int()
    .positive()
    .max(5000, "Width cannot exceed 5000 pixels")
    .optional(),
  height: z.coerce
    .number()
    .int()
    .positive()
    .max(5000, "Height cannot exceed 5000 pixels")
    .optional(),
  quality: z
    .union([
      z.enum(["auto", "auto:best", "auto:good", "auto:eco", "auto:low"]),
      z.coerce.number().int().min(1).max(100),
    ])
    .optional(),
  format: z
    .enum(["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "tiff", "auto"])
    .optional(),
  crop: z
    .enum([
      "scale",
      "fit",
      "limit",
      "mfit",
      "fill",
      "lfill",
      "pad",
      "lpad",
      "mpad",
      "crop",
      "thumb",
      "imagga_crop",
      "imagga_scale",
    ])
    .optional(),
});

// User ID param schema
export const userIdParamSchema = z.object({
  userId: z.coerce.number().int().positive({
    message: "User ID must be a positive integer",
  }),
});
