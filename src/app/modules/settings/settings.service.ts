import { Request } from "express";
import httpStatus from "http-status";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import imageService from "../images/image.service";

type DeliveryChargeInput = {
  id?: number;
  zone: string;
  amount: number;
  free_delivery_threshold?: number;
};

// Resolves stored Cloudreve URIs to direct HTTP URLs for logo and favicon
const normalizeLogoFavicon = <
  T extends { site_logo_url: string | null; site_favicon_url: string | null },
>(
  settings: T,
) => ({
  ...settings,
  site_logo_url: settings.site_logo_url
    ? settings.site_logo_url.startsWith("http")
      ? settings.site_logo_url
      : imageService.generateOptimizedUrl(settings.site_logo_url)
    : null,
  site_favicon_url: settings.site_favicon_url
    ? settings.site_favicon_url.startsWith("http")
      ? settings.site_favicon_url
      : imageService.generateOptimizedUrl(settings.site_favicon_url)
    : null,
});

const settingsWithCharges = {
  include: { delivery_charges: true },
} as const;

const getSettings = async () => {
  const settings = await prisma.settings.findFirst(settingsWithCharges);
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found");
  return normalizeLogoFavicon(settings);
};

const createSettings = async (req: Request) => {
  const existing = await prisma.settings.findFirst();
  if (existing)
    throw new ApiError(httpStatus.CONFLICT, "Settings already exist. Use PATCH to update.");

  const { delivery_charges, ...rest } = req.body as {
    delivery_charges?: DeliveryChargeInput[];
    [key: string]: unknown;
  };
  const data: Record<string, unknown> = { ...rest };

  if (req.files) {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (files.site_logo) {
      const file = files.site_logo[0];
      const ext = file.originalname.split(".").pop()?.toLowerCase() || "png";
      const uploaded = await imageService.uploadFromBuffer(file.buffer, {
        folder: "application/logo",
        public_id: "site_logo",
        format: ext,
      });
      data.site_logo_url = uploaded.secure_url;
    }

    if (files.site_favicon) {
      const file = files.site_favicon[0];
      const ext = file.originalname.split(".").pop()?.toLowerCase() || "ico";
      const uploaded = await imageService.uploadFromBuffer(file.buffer, {
        folder: "application/favicon",
        public_id: "site_favicon",
        format: ext,
      });
      data.site_favicon_url = uploaded.secure_url;
    }
  }

  const settings = await prisma.$transaction(async (tx) => {
    const created = await tx.settings.create({ data: data as never });

    if (delivery_charges?.length) {
      await tx.deliveryCharge.createMany({
        data: delivery_charges.map((c) => ({
          settings_id: created.id,
          zone: c.zone,
          amount: c.amount,
          free_delivery_threshold: c.free_delivery_threshold ?? 0,
        })),
      });
    }

    return tx.settings.findUniqueOrThrow({
      where: { id: created.id },
      include: { delivery_charges: true },
    });
  });

  return normalizeLogoFavicon(settings);
};

const updateSettings = async (req: Request) => {
  const existing = await prisma.settings.findFirst();
  if (!existing)
    throw new ApiError(httpStatus.NOT_FOUND, "Settings not found. Create settings first.");

  const { delivery_charges, ...rest } = req.body as {
    delivery_charges?: DeliveryChargeInput[];
    [key: string]: unknown;
  };
  const data: Record<string, unknown> = { ...rest };

  if (req.files) {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (files.site_logo) {
      if (existing.site_logo_url?.startsWith("cloudreve://")) {
        await imageService.deleteImage(existing.site_logo_url).catch(() => undefined);
      }
      const file = files.site_logo[0];
      const ext = file.originalname.split(".").pop()?.toLowerCase() || "png";
      const uploaded = await imageService.uploadFromBuffer(file.buffer, {
        folder: "application/logo",
        public_id: "site_logo",
        format: ext,
      });
      data.site_logo_url = uploaded.secure_url;
    }

    if (files.site_favicon) {
      if (existing.site_favicon_url?.startsWith("cloudreve://")) {
        await imageService.deleteImage(existing.site_favicon_url).catch(() => undefined);
      }
      const file = files.site_favicon[0];
      const ext = file.originalname.split(".").pop()?.toLowerCase() || "ico";
      const uploaded = await imageService.uploadFromBuffer(file.buffer, {
        folder: "application/favicon",
        public_id: "site_favicon",
        format: ext,
      });
      data.site_favicon_url = uploaded.secure_url;
    }
  }

  const settings = await prisma.$transaction(async (tx) => {
    const updated = await tx.settings.update({
      where: { id: existing.id },
      data: data as never,
    });

    if (delivery_charges !== undefined) {
      // Delete all existing charges then recreate — simplest replace-all strategy
      await tx.deliveryCharge.deleteMany({ where: { settings_id: existing.id } });

      if (delivery_charges.length) {
        await tx.deliveryCharge.createMany({
          data: delivery_charges.map((c) => ({
            settings_id: updated.id,
            zone: c.zone,
            amount: c.amount,
            free_delivery_threshold: c.free_delivery_threshold ?? 0,
          })),
        });
      }
    }

    return tx.settings.findUniqueOrThrow({
      where: { id: updated.id },
      include: { delivery_charges: true },
    });
  });

  return normalizeLogoFavicon(settings);
};

const getDeliveryCharges = async () => {
  const settings = await prisma.settings.findFirst();
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found");
  return prisma.deliveryCharge.findMany({ where: { settings_id: settings.id } });
};

const getLogoUrl = async () => {
  const settings = await prisma.settings.findFirst({
    select: { site_logo_url: true, site_favicon_url: true },
  });
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found");
  return normalizeLogoFavicon({
    ...settings,
    site_logo_url: settings.site_logo_url ?? null,
    site_favicon_url: settings.site_favicon_url ?? null,
  });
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
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found");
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
  if (!settings) throw new ApiError(httpStatus.NOT_FOUND, "Settings not found");
  return settings;
};

export const settingsService = {
  getSettings,
  createSettings,
  updateSettings,
  getDeliveryCharges,
  getLogoUrl,
  getSocialLinks,
  getContactInfo,
};
