import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

(async () => {
  try {
    const usuarios = await prisma.usuarios.findMany({ take: 5 });
    console.log("Conexion exitosa. Usuarios encontrados:");
    console.log(usuarios);
  } catch (error) {
    console.error("Error al conectar con la base de datos:", error.message);
  } finally {
    await prisma.$disconnect();
  }
})();
