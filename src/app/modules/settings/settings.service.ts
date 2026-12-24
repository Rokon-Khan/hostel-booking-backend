import { Request } from "express";
import httpStatus from "http-status";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { fileUploader } from "../../helpers/fileUploader";

const getSettings = async () => {
  const settings = await prisma.settings.findFirst();
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found.");
  return settings;
};

const createSettings = async (req: Request) => {
  const existing = await prisma.settings.findFirst();
  if (existing) {
    throw new ApiError(
      httpStatus.CONFLICT,
      "Settings already exist. Use PATCH to update.",
    );
  }

  const data: Record<string, unknown> = { ...(req.body ?? {}) };
  const files = req.files as
    | { [fieldname: string]: Express.Multer.File[] }
    | undefined;

  if (files?.site_logo?.[0]) {
    const uploaded = await fileUploader.uploadToCloudinary(files.site_logo[0], {
      folder: "thikana/settings",
      publicId: "site_logo",
    });
    data.site_logo_url = uploaded.secure_url;
  }

  if (files?.site_favicon?.[0]) {
    const uploaded = await fileUploader.uploadToCloudinary(
      files.site_favicon[0],
      {
        folder: "thikana/settings",
        publicId: "site_favicon",
      },
    );
    data.site_favicon_url = uploaded.secure_url;
  }

  return prisma.settings.create({ data: data as never });
};

const updateSettings = async (req: Request) => {
  const existing = await prisma.settings.findFirst();
  if (!existing) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Settings not found. Create settings first.",
    );
  }

  const data: Record<string, unknown> = { ...(req.body ?? {}) };
  const files = req.files as
    | { [fieldname: string]: Express.Multer.File[] }
    | undefined;

  if (files?.site_logo?.[0]) {
    const uploaded = await fileUploader.uploadToCloudinary(files.site_logo[0], {
      folder: "thikana/settings",
      oldImageUrl: existing.site_logo_url,
      publicId: `site_logo_${Date.now()}`,
    });
    data.site_logo_url = uploaded.secure_url;
  }

  if (files?.site_favicon?.[0]) {
    const uploaded = await fileUploader.uploadToCloudinary(
      files.site_favicon[0],
      {
        folder: "thikana/settings",
        oldImageUrl: existing.site_favicon_url,
        publicId: `site_favicon_${Date.now()}`,
      },
    );
    data.site_favicon_url = uploaded.secure_url;
  }

  return prisma.settings.update({
    where: { id: existing.id },
    data: data as never,
  });
};

const getLogoUrl = async () => {
  const settings = await prisma.settings.findFirst({
    select: { site_logo_url: true, site_favicon_url: true },
  });
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found.");
  return settings;
};

const getSocialLinks = async () => {
  const settings = await prisma.settings.findFirst({
    select: {
      facebook_url: true,
      twitter_url: true,
      instagram_url: true,
      youTube_url: true,
      linkedin_url: true,
    },
  });
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found.");
  return settings;
};

const getContactInfo = async () => {
  const settings = await prisma.settings.findFirst({
    select: {
      contact_email: true,
      contact_phone: true,
      address: true,
      company_details: true,
      vat_number: true,
      tax_id: true,
      company_reg_number: true,
    },
  });
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found.");
  return settings;
};

export const settingsService = {
  getSettings,
  createSettings,
  updateSettings,
  getLogoUrl,
  getSocialLinks,
  getContactInfo,
};
