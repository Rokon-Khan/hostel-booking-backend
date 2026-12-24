import type { UserRole, UserStatus } from "../../../generated/prisma/client";

export type IAuthUser = {
  id: string;
  email: string;
  fullName?: string;
  phoneNumber?: string | null;
  role: UserRole;
  status?: UserStatus;
};
