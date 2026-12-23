import multer from "multer";
import imageService from "../modules/images/image.service";

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are allowed"));
      return;
    }

    cb(null, true);
  },
});

const uploadToCloudinary = async (
  file: Express.Multer.File,
  existingImageUri?: string,
) => {
  if (existingImageUri && existingImageUri.startsWith("cloudreve://")) {
    await imageService.deleteImage(existingImageUri).catch(() => undefined);
  }

  const formatFromName = file.originalname.includes(".")
    ? file.originalname.split(".").pop()?.toLowerCase()
    : undefined;

  return imageService.uploadFromBuffer(file.buffer, {
    folder: "users",
    format: formatFromName,
  });
};

export const fileUploader = {
  upload,
  uploadToCloudinary,
};
