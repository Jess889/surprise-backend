import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const SECRET = process.env.JWT_SECRET || "super-secret-key";
const ALLOWED_ROLES = new Set(["admin", "empleado", "employee"]);

const signToken = (user) => {
  return jwt.sign(
    { userId: user.id, role: user.role, email: user.email, name: user.NAME },
    SECRET,
    { expiresIn: "1h" }
  );
};

export const loginMobile = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: "Email y contraseña requeridos" });
    }

    const user = await prisma.usuarios.findFirst({
      where: { email, blocked: false },
    });

    if (!user) {
      return res.status(401).json({ message: "Usuario no encontrado o bloqueado" });
    }

    const ok = await bcrypt.compare(password, user.PASSWORD || "");
    if (!ok) {
      return res.status(401).json({ message: "Contraseña incorrecta" });
    }

    const role = String(user.role || "").toLowerCase();
    if (!ALLOWED_ROLES.has(role)) {
      return res.status(403).json({ message: "Rol no autorizado para la app móvil" });
    }

    await prisma.usuarios.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    const token = signToken(user);

    return res.json({
      message: "Inicio de sesión exitoso",
      token,
      user: {
        id: user.id,
        nombre: user.NAME,
        apellido: user.lastname,
        email: user.email,
        telefono: user.telefono,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Error en loginMobile:", error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};

export const meMobile = async (req, res) => {
  try {
    const user = await prisma.usuarios.findFirst({
      where: { id: req.userId },
      select: {
        id: true,
        NAME: true,
        lastname: true,
        email: true,
        telefono: true,
        role: true,
        lastLogin: true,
      },
    });

    if (!user) return res.status(404).json({ message: "Usuario no encontrado" });
    return res.json(user);
  } catch (err) {
    console.error("Error en meMobile:", err);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};
