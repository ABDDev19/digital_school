import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DATABASE_URL_POOLED?.trim() || process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error("DATABASE_URL or DATABASE_URL_POOLED is required. Copy .env.example to .env and set it first.");
}

const globalForPrisma = globalThis;
const adapter = new PrismaPg({ connectionString });

export const prisma =
  globalForPrisma.digitalSchoolPrisma ??
  new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.digitalSchoolPrisma = prisma;
}
