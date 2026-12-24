import httpStatus from "http-status";
import ApiError from "../errorHelpers/ApiError";

export const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "");

export const formatPoishaAsBdt = (poisha: number): string => {
  const taka = Math.round(poisha / 100);
  return `BDT ${new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 0,
  }).format(taka)}`;
};

export const formatPoishaAsTakaSymbol = (poisha: number): string => {
  const taka = Math.round(poisha / 100);
  return `৳${new Intl.NumberFormat("en-BD", {
    maximumFractionDigits: 0,
  }).format(taka)}`;
};

export const normalizeBdPhone = (value: string) => {
  const digits = value.replace(/\D/g, "");
  if (/^01[3-9]\d{8}$/.test(digits)) return `+88${digits}`;
  if (/^8801[3-9]\d{8}$/.test(digits)) return `+${digits}`;
  if (digits.length >= 10 && digits.length <= 15) return value.trim();
  throw new ApiError(
    httpStatus.UNPROCESSABLE_ENTITY,
    "Enter a valid phone number.",
  );
};
