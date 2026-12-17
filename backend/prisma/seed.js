import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/db.js";

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    console.log("Admin seed skipped. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env.");
    return;
  }

  if (password.length < 14) {
    throw new Error("ADMIN_PASSWORD must be at least 14 characters long.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      email,
      name: process.env.ADMIN_NAME?.trim() || "Digital School Administrator",
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`Administrator is ready for ${email}.`);
}

main()
  .catch((error) => {
    console.error("Could not seed the administrator.", error.message);
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
