import { fileUploader } from "../../helpers/fileUploader";

export class ImageService {
  async uploadImage(
    file: Express.Multer.File,
    folder = "thikana/uploads",
    oldImageUrl?: string | null,
    publicId?: string,
  ) {
    const result = await fileUploader.uploadToCloudinary(file, {
      folder,
      oldImageUrl,
      publicId,
    });
    return {
      url: result.secure_url,
      secure_url: result.secure_url,
      public_id: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
    };
  }

  async deleteImageByUrl(url: string) {
    const publicId = fileUploader.extractCloudinaryPublicId(url);
    if (publicId) {
      await fileUploader.deleteFromCloudinary(publicId, "image");
    }
    return { result: "ok" };
  }

  async deleteImageByPublicId(publicId: string) {
    await fileUploader.deleteFromCloudinary(publicId, "image");
    return { result: "ok" };
  }
}

export default new ImageService();
