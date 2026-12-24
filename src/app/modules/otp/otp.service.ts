import config from "../../../config";
import { getIORedis } from "../../../config/ioredis.config";

export type OtpPurpose = "email_verification" | "password_reset";

function otpKey(email: string, purpose: OtpPurpose): string {
  return `${config.redis.prefix}:otp:${purpose}:${email.toLowerCase()}`;
}

function cooldownKey(email: string, purpose: OtpPurpose): string {
  return `${config.redis.prefix}:otp_cd:${purpose}:${email.toLowerCase()}`;
}

export async function storeOTP(
  email: string,
  purpose: OtpPurpose,
  otp: string,
  ttlSec = 300,
): Promise<void> {
  const redis = getIORedis();
  await redis.set(otpKey(email, purpose), otp, "EX", ttlSec);
  await redis.set(cooldownKey(email, purpose), "1", "EX", 60);
}

export async function verifyOTP(
  email: string,
  purpose: OtpPurpose,
  otp: string,
): Promise<boolean> {
  const redis = getIORedis();
  const key = otpKey(email, purpose);
  const stored = await redis.get(key);
  if (!stored) return false;
  const match = stored === otp.trim();
  if (match) {
    await redis.del(key);
    await redis.del(cooldownKey(email, purpose));
  }
  return match;
}

export async function resendAllowed(
  email: string,
  purpose: OtpPurpose,
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const redis = getIORedis();
  const ttl = await redis.ttl(cooldownKey(email, purpose));
  if (ttl > 0) {
    return { allowed: false, retryAfterSec: ttl };
  }
  return { allowed: true, retryAfterSec: 0 };
}
