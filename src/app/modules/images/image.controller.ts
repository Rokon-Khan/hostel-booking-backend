import { Request, Response } from "express";
import httpStatus from "http-status";
import { prisma } from "../../../lib/prisma";
import { sendResponse } from "../../shared/sendResponse";
import logger from "../../utils/logger";
import imageService from "./image.service";

type UploadRequest = Request & { file?: Express.Multer.File };

const parsePositiveInt = (value: unknown): number => {
  const rawValue = Array.isArray(value) ? value[0] : value;
  const parsed = Number(rawValue);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : Number.NaN;
};

export class ImageController {
  async uploadProductImage(req: UploadRequest, res: Response) {
    try {
      if (!req.file) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "No product image file provided",
        });
        return;
      }

      const productId = parsePositiveInt(req.params.productId);
      if (!productId || Number.isNaN(productId)) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "Valid product ID is required",
        });
        return;
      }

      const product = await prisma.product.findFirst({
        where: {
          id: productId,
          deletedAt: null,
        },
        select: {
          id: true,
        },
      });

      if (!product) {
        sendResponse(res, {
          httpStatusCode: httpStatus.NOT_FOUND,
          success: false,
          message: "Product not found",
        });
        return;
      }

      const result = await imageService.uploadFromBuffer(req.file.buffer, {
        folder: "products",
        public_id: `product_${productId}_${Date.now()}`,
        quality: "auto",
      });

      const imageCount = await prisma.productImage.count({
        where: { productId },
      });

      const altText =
        typeof req.body.altText === "string" ? req.body.altText : undefined;

      const positionValue = Number(req.body.position);
      const position = Number.isInteger(positionValue)
        ? positionValue
        : imageCount;

      const isPrimaryValue = req.body.isPrimary;
      const isPrimary =
        isPrimaryValue === true ||
        isPrimaryValue === "true" ||
        isPrimaryValue === "1";

      if (isPrimary) {
        await prisma.productImage.updateMany({
          where: { productId },
          data: { isPrimary: false },
        });
      }

      const createdImage = await prisma.productImage.create({
        data: {
          productId,
          imageUrl: result.public_id,
          altText,
          position,
          isPrimary,
        },
      });

      sendResponse(res, {
        httpStatusCode: httpStatus.CREATED,
        success: true,
        message: "Product image uploaded successfully",
        data: {
          ...createdImage,
          imageUrl: result.secure_url,
        },
      });
    } catch (error) {
      logger.error(
        { error, productId: req.params.productId },
        "upload-product-image",
      );
      sendResponse(res, {
        httpStatusCode: httpStatus.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to upload product image",
      });
    }
  }

  async uploadUserAvatar(req: UploadRequest, res: Response) {
    try {
      if (!req.file) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "No avatar file provided",
        });
        return;
      }

      const userId = parsePositiveInt(req.params.userId);
      if (!userId || Number.isNaN(userId)) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "Valid user ID is required",
        });
        return;
      }

      const user = await prisma.user.findFirst({
        where: {
          id: userId,
          isDeleted: false,
        },
        select: {
          id: true,
          profilePhoto: true,
        },
      });

      if (!user) {
        sendResponse(res, {
          httpStatusCode: httpStatus.NOT_FOUND,
          success: false,
          message: "User not found",
        });
        return;
      }

      if (user.profilePhoto && user.profilePhoto.startsWith("cloudreve://")) {
        try {
          await imageService.deleteImage(user.profilePhoto);
        } catch (error) {
          logger.warn({ error, userId }, "delete-old-avatar");
        }
      }

      const result = await imageService.uploadFromBuffer(req.file.buffer, {
        folder: "avatars",
        public_id: `user_${userId}_avatar`,
        width: 500,
        height: 500,
        crop: "fill",
        quality: "auto",
      });

      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          profilePhoto: result.public_id,
        },
      });

      sendResponse(res, {
        httpStatusCode: httpStatus.OK,
        success: true,
        message: "Avatar uploaded successfully",
        data: {
          public_id: result.public_id,
          secure_url: result.secure_url,
          width: result.width,
          height: result.height,
        },
      });
    } catch (error) {
      logger.error({ error, userId: req.params.userId }, "upload-user-avatar");
      sendResponse(res, {
        httpStatusCode: httpStatus.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to upload avatar",
      });
    }
  }

  async deleteUserAvatar(req: Request, res: Response) {
    try {
      const userId = parsePositiveInt(req.params.userId);
      if (!userId || Number.isNaN(userId)) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "Valid user ID is required",
        });
        return;
      }

      const user = await prisma.user.findFirst({
        where: {
          id: userId,
          isDeleted: false,
        },
        select: {
          id: true,
          profilePhoto: true,
        },
      });

      if (!user) {
        sendResponse(res, {
          httpStatusCode: httpStatus.NOT_FOUND,
          success: false,
          message: "User not found",
        });
        return;
      }

      if (!user.profilePhoto) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "User has no avatar to delete",
        });
        return;
      }

      if (user.profilePhoto.startsWith("cloudreve://")) {
        await imageService.deleteImage(user.profilePhoto);
      }

      await prisma.user.update({
        where: {
          id: userId,
        },
        data: {
          profilePhoto: null,
        },
      });

      sendResponse(res, {
        httpStatusCode: httpStatus.OK,
        success: true,
        message: "Avatar deleted successfully",
      });
    } catch (error) {
      logger.error({ error, userId: req.params.userId }, "delete-user-avatar");
      sendResponse(res, {
        httpStatusCode: httpStatus.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to delete avatar",
      });
    }
  }

  getOptimizedUrl(req: Request, res: Response) {
    try {
      const { publicId } = req.query;

      if (!publicId) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "Public ID is required",
        });
        return;
      }

      const url = imageService.generateOptimizedUrl(publicId as string);

      sendResponse(res, {
        httpStatusCode: httpStatus.OK,
        success: true,
        message: "Optimized URL generated",
        data: { url },
      });
    } catch (error) {
      logger.error({ error }, "get-optimized-url");
      sendResponse(res, {
        httpStatusCode: httpStatus.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to generate optimized URL",
      });
    }
  }

  async uploadBannerImage(req: UploadRequest, res: Response) {
    try {
      if (!req.file) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "No image file provided",
        });
        return;
      }

      const result = await imageService.uploadApplicationImage(req.file.buffer, "banner");

      sendResponse(res, {
        httpStatusCode: httpStatus.CREATED,
        success: true,
        message: "Banner image uploaded successfully",
        data: {
          public_id: result.public_id,
          secure_url: result.url,
        },
      });
    } catch (error) {
      logger.error({ error }, "upload-banner-image");
      sendResponse(res, {
        httpStatusCode: httpStatus.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to upload banner image",
      });
    }
  }

  async uploadBlogCoverImage(req: UploadRequest, res: Response) {
    try {
      if (!req.file) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "No image file provided",
        });
        return;
      }

      const blogId = parsePositiveInt(req.params.blogId);
      if (!blogId || Number.isNaN(blogId)) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "Valid blog ID is required",
        });
        return;
      }

      const result = await imageService.uploadCustomerProfileImage(req.file.buffer, blogId);

      sendResponse(res, {
        httpStatusCode: httpStatus.CREATED,
        success: true,
        message: "Blog cover image uploaded successfully",
        data: {
          public_id: result.public_id,
          secure_url: result.url,
        },
      });
    } catch (error) {
      logger.error({ error, blogId: req.params.blogId }, "upload-blog-cover-image");
      sendResponse(res, {
        httpStatusCode: httpStatus.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to upload blog cover image",
      });
    }
  }

  async uploadReviewImage(req: UploadRequest, res: Response) {
    try {
      if (!req.file) {
        sendResponse(res, {
          httpStatusCode: httpStatus.BAD_REQUEST,
          success: false,
          message: "No image file provided",
        });
        return;
      }

      const result = await imageService.uploadFromBuffer(req.file.buffer, {
        folder: "reviews",
        public_id: `review_${Date.now()}`,
      });

      sendResponse(res, {
        httpStatusCode: httpStatus.CREATED,
        success: true,
        message: "Review image uploaded successfully",
        data: {
          public_id: result.public_id,
          secure_url: result.secure_url,
        },
      });
    } catch (error) {
      logger.error({ error }, "upload-review-image");
      sendResponse(res, {
        httpStatusCode: httpStatus.INTERNAL_SERVER_ERROR,
        success: false,
        message: "Failed to upload review image",
      });
    }
  }
}
