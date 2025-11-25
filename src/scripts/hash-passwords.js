import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const SALT_ROUNDS = 10;

const looksHashed = (p = "") =>
  p.startsWith("$2a$") || p.startsWith("$2b$") || p.startsWith("$2y$");

async function run() {
  try {
    const users = await prisma.usuarios.findMany({
      select: { id: true, email: true, PASSWORD: true },
    });

    let updated = 0;

    for (const u of users) {
      const pwd = (u.PASSWORD || "").trim();
      if (!pwd) continue;

      if (looksHashed(pwd)) {
        continue;
      }

      const hash = await bcrypt.hash(pwd, SALT_ROUNDS);
      await prisma.usuarios.update({
        where: { id: u.id },
        data: { PASSWORD: hash },
      });
      updated++;
      console.log(`Hasheada contraseña de: ${u.email}`);
    }

    console.log(`Listo. Contraseñas actualizadas: ${updated}`);
  } catch (err) {
    console.error("Error hasheando contraseñas:", err);
  } finally {
    await prisma.$disconnect();
  }
}

run();
