// lib/prisma.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ['query'], // ให้มันโชว์คำสั่ง SQL ใน Terminal เพื่อไว้ไล่บั๊ก
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;