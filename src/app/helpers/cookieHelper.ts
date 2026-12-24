import { CookieOptions, Response } from "express";
import config from "../../config";

export function parseDurationToMs(
  value: string | undefined,
  fallbackMs: number,
): number {
  if (!value) return fallbackMs;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) {
    const num = Number(trimmed);
    return Number.isFinite(num) && num > 0 ? num : fallbackMs;
  }

  const match = trimmed.match(/^(\d+(?:\.\d+)?)\s*([smhd])$/i);
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return Math.round(amount * (multipliers[unit] || 1000));
}

function baseCookieOptions(): CookieOptions {
  const isProd = config.node_env === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken?: string,
) {
  const accessMaxAge = parseDurationToMs(config.jwt.expires_in, 15 * 60 * 1000);
  res.cookie("accessToken", accessToken, {
    ...baseCookieOptions(),
    maxAge: accessMaxAge,
  });

  if (refreshToken) {
    const refreshMaxAge = parseDurationToMs(
      config.jwt.refresh_token_expires_in,
      7 * 24 * 60 * 60 * 1000,
    );
    res.cookie("refreshToken", refreshToken, {
      ...baseCookieOptions(),
      maxAge: refreshMaxAge,
    });
  }
}

export function clearAuthCookies(res: Response) {
  res.clearCookie("accessToken", baseCookieOptions());
  res.clearCookie("refreshToken", baseCookieOptions());
}
