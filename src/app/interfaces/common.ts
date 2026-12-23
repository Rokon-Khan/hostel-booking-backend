import type { UserRole } from "../../../generated/prisma/client";

export type IAuthUser = {
  id: number;
  email: string;
  phoneNumber?: string;
  role: UserRole;
};
