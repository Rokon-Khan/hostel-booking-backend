import * as bcrypt from "bcryptjs";
import httpStatus from "http-status";
import { Secret } from "jsonwebtoken";
import { Gender, UserRole, UserStatus } from "../../../../generated/prisma/enums";
import config from "../../../config";
import { prisma } from "../../../lib/prisma";
import ApiError from "../../errorHelpers/ApiError";
import { jwtHelpers } from "../../helpers/jwtHelper";
import { IAuthUser } from "../../interfaces/common";
import {
  sendEmailVerification,
  sendPasswordResetOTP,
} from "../../utils/emailTemplates";
import { generateOTP } from "../../utils/generate.otp";
import logger from "../../utils/logger";
import { OtpPurpose, resendAllowed, storeOTP, verifyOTP } from "../otp/otp.service";

const safeUserSelect = {
  id: true,
  email: true,
  fullName: true,
  phoneNumber: true,
  profilePhoto: true,
  address: true,
  profession: true,
  bio: true,
  university: true,
  role: true,
  gender: true,
  dateOfBirth: true,
  status: true,
  isEmailVerified: true,
  createdAt: true,
  updatedAt: true,
} as const;

const registration = async (payload: {
  email: string;
  fullName: string;
  password: string;
  phoneNumber?: string;
  gender: "MALE" | "FEMALE";
  university?: string;
}) => {
  const email = payload.email.toLowerCase().trim();
  const existingUser = await prisma.user.findUnique({ where: { email } });

  if (existingUser) {
    throw new ApiError(httpStatus.CONFLICT, "An account with this email already exists.");
  }

  if (payload.phoneNumber) {
    const phoneExists = await prisma.user.findUnique({
      where: { phoneNumber: payload.phoneNumber },
    });
    if (phoneExists) {
      throw new ApiError(httpStatus.CONFLICT, "This phone number is already registered.");
    }
  }

  if (payload.gender !== Gender.MALE && payload.gender !== Gender.FEMALE) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Please select your gender (Male or Female).",
    );
  }

  const hashedPassword = await bcrypt.hash(payload.password, config.salt_round);

  // Security: every public registration ALWAYS gets STUDENT role.
  const user = await prisma.user.create({
    data: {
      email,
      fullName: payload.fullName.trim(),
      password: hashedPassword,
      phoneNumber: payload.phoneNumber ?? null,
      gender: payload.gender,
      university: payload.university ?? null,
      role: UserRole.STUDENT,
      status: UserStatus.ACTIVE,
      isEmailVerified: false,
    },
    select: safeUserSelect,
  });

  const otp = generateOTP();
  await storeOTP(email, "email_verification", otp, 300);

  await sendEmailVerification(email, otp, user.fullName).catch((err) => {
    logger.error({ err, email }, "Failed to send verification OTP email");
    throw new ApiError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "Account created, but failed to send verification email. Please use Resend OTP.",
    );
  });

  await prisma.otpLog
    .create({
      data: {
        email,
        purpose: "email_verification",
        success: true,
      },
    })
    .catch(() => undefined);

  return {
    user,
    message: "Registration successful! OTP sent to your email for verification.",
  };
};

const verifyEmail = async (payload: { email: string; otp: string }) => {
  const email = payload.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || user.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  if (user.isEmailVerified) {
    return { message: "Email is already verified. You can sign in now." };
  }

  const isValidOTP = await verifyOTP(email, "email_verification", payload.otp);

  if (!isValidOTP) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid or expired OTP!");
  }

  await prisma.user.update({
    where: { email },
    data: { isEmailVerified: true },
  });

  return { message: "Email verified successfully!" };
};

const loginUser = async (payload: { email: string; password: string }) => {
  const email = payload.email.toLowerCase().trim();
  const userData = await prisma.user.findUnique({
    where: { email },
  });

  if (!userData || userData.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password.");
  }

  if (userData.status === UserStatus.BLOCKED) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "This account has been blocked. Please contact the administrator.",
    );
  }

  if (userData.status === UserStatus.INACTIVE) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "This account is inactive. Please contact the administrator.",
    );
  }

  const isCorrectPassword = await bcrypt.compare(
    payload.password,
    userData.password,
  );

  if (!isCorrectPassword) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password.");
  }

  if (!userData.isEmailVerified) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Please verify your email address before signing in.",
    );
  }

  const tokenPayload = {
    id: userData.id,
    email: userData.email,
    role: userData.role,
  };

  const accessToken = jwtHelpers.generateToken(
    tokenPayload,
    config.jwt.jwt_access_secret as Secret,
    config.jwt.expires_in,
  );

  const refreshToken = jwtHelpers.generateToken(
    tokenPayload,
    config.jwt.jwt_refresh_secret as Secret,
    config.jwt.refresh_token_expires_in,
  );

  const user = await prisma.user.findUnique({
    where: { id: userData.id },
    select: safeUserSelect,
  });

  return {
    accessToken,
    refreshToken,
    role: userData.role,
    user,
  };
};

const refreshToken = async (token: string | undefined) => {
  if (!token) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Refresh token is required!");
  }

  let decodedData;
  try {
    decodedData = jwtHelpers.verifyToken(
      token,
      config.jwt.jwt_refresh_secret as Secret,
    );
  } catch {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid or expired refresh token!");
  }

  const userData = await prisma.user.findUnique({
    where: decodedData.id
      ? { id: decodedData.id }
      : { email: decodedData.email },
  });

  if (!userData || userData.status !== UserStatus.ACTIVE) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Account is not active.");
  }

  const accessToken = jwtHelpers.generateToken(
    {
      id: userData.id,
      email: userData.email,
      role: userData.role,
    },
    config.jwt.jwt_access_secret as Secret,
    config.jwt.expires_in,
  );

  return {
    accessToken,
    role: userData.role,
  };
};

const changePassword = async (
  user: IAuthUser,
  payload: { oldPassword: string; newPassword: string },
) => {
  const userData = await prisma.user.findUnique({
    where: { id: user.id },
  });

  if (!userData || userData.status !== UserStatus.ACTIVE) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  const isCorrectPassword = await bcrypt.compare(
    payload.oldPassword,
    userData.password,
  );

  if (!isCorrectPassword) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Current password is incorrect.");
  }

  if (payload.oldPassword === payload.newPassword) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "New password must be different from your current password.",
    );
  }

  const hashedPassword = await bcrypt.hash(
    payload.newPassword,
    config.salt_round,
  );

  await prisma.user.update({
    where: { id: userData.id },
    data: { password: hashedPassword },
  });

  return { message: "Password changed successfully!" };
};

const forgotPassword = async (payload: { email: string }) => {
  const email = payload.email.toLowerCase().trim();
  const userData = await prisma.user.findUnique({ where: { email } });

  if (!userData || userData.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "No account found with that email.");
  }

  if (userData.status === UserStatus.BLOCKED) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "This account has been blocked. Please contact the administrator.",
    );
  }

  const gate = await resendAllowed(email, "password_reset");
  if (!gate.allowed) {
    throw new ApiError(
      httpStatus.TOO_MANY_REQUESTS,
      `Please wait ${gate.retryAfterSec} seconds before requesting another OTP.`,
    );
  }

  const otp = generateOTP();
  await storeOTP(email, "password_reset", otp, 300);
  await sendPasswordResetOTP(userData.email, otp, userData.fullName);

  await prisma.otpLog
    .create({
      data: {
        email,
        purpose: "password_reset",
        success: true,
      },
    })
    .catch(() => undefined);

  return { message: "Password reset OTP sent to your email!" };
};

const resetPassword = async (payload: {
  email: string;
  otp: string;
  newPassword: string;
}) => {
  const email = payload.email.toLowerCase().trim();
  const userData = await prisma.user.findUnique({ where: { email } });

  if (!userData || userData.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  const isValidOTP = await verifyOTP(email, "password_reset", payload.otp);

  if (!isValidOTP) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid or expired OTP!");
  }

  const hashedPassword = await bcrypt.hash(
    payload.newPassword,
    config.salt_round,
  );

  await prisma.user.update({
    where: { email },
    data: { password: hashedPassword },
  });

  return { message: "Password reset successfully!" };
};

const getMe = async (user: IAuthUser) => {
  const userData = await prisma.user.findUnique({
    where: { id: user.id },
    select: safeUserSelect,
  });

  if (!userData || userData.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  return userData;
};

const resendOTP = async (payload: { email: string; purpose: OtpPurpose }) => {
  const email = payload.email.toLowerCase().trim();
  const userData = await prisma.user.findUnique({ where: { email } });

  if (!userData || userData.status === UserStatus.DELETED) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found!");
  }

  if (payload.purpose === "email_verification" && userData.isEmailVerified) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email is already verified.");
  }

  const gate = await resendAllowed(email, payload.purpose);
  if (!gate.allowed) {
    throw new ApiError(
      httpStatus.TOO_MANY_REQUESTS,
      `Please wait ${gate.retryAfterSec} seconds before requesting another OTP.`,
    );
  }

  const otp = generateOTP();
  await storeOTP(email, payload.purpose, otp, 300);

  if (payload.purpose === "email_verification") {
    await sendEmailVerification(email, otp, userData.fullName);
  } else {
    await sendPasswordResetOTP(email, otp, userData.fullName);
  }

  await prisma.otpLog
    .create({
      data: {
        email,
        purpose: payload.purpose,
        success: true,
      },
    })
    .catch(() => undefined);

  return { message: "OTP sent successfully!" };
};

export const AuthServices = {
  registration,
  verifyEmail,
  loginUser,
  refreshToken,
  changePassword,
  forgotPassword,
  resetPassword,
  getMe,
  resendOTP,
};
