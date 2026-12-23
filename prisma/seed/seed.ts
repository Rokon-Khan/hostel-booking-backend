import * as bcrypt from "bcryptjs";
import { UserRole } from "../../generated/prisma/client";
import { prisma } from "../../src/lib/prisma";

async function main() {
  const adminEmail = "rokonjust@gmail.com";
  const adminPassword = "Pass@135";

  // Check if admin already exists
  const existingAdmin = await prisma.user.findUnique({
    where: { email: adminEmail },
  });

  if (existingAdmin) {
    console.log("Admin user already exists");
    return;
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(adminPassword, 12);

  // Create admin user
  const admin = await prisma.user.create({
    data: {
      email: adminEmail,
      fullName: "Super Admin",
      password: hashedPassword,
      role: UserRole.ADMIN,
      isEmailVerified: true,
    },
  });

  console.log("Admin user created successfully:", admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
