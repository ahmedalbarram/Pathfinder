import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const username = "pathfinder-admin";
const email = `${username}@admin.pathfinder.local`;
const password = randomBytes(24).toString("base64url");
const prisma = new PrismaClient();

try {
  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    console.error("The private admin account already exists. Refusing to replace its password.");
    process.exitCode = 1;
  } else {
    await prisma.user.create({
      data: { name: "Pathfinder Administrator", email, role: "ADMIN", passwordHash: await bcrypt.hash(password, 12) },
    });
    console.log("Private Pathfinder admin account created. Save this one-time password securely:");
    console.log(`Username: ${username}`);
    console.log(`Password: ${password}`);
  }
} finally {
  await prisma.$disconnect();
}
