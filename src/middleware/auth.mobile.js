import jwt from "jsonwebtoken";
const SECRET = process.env.JWT_SECRET || "super-secret-key";

export const isAuthenticatedMobile = (req, res, next) => {
  const hdr = req.headers.authorization || "";
  let token = null;

  if (hdr && hdr.startsWith("Bearer ")) token = hdr.slice(7);

  if (!token) return res.status(401).json({ message: "Token faltante" });

  try {
    const decoded = jwt.verify(token, SECRET);
    req.userId = decoded.userId;
    req.role = decoded.role;
    next();
  } catch {
    return res.status(401).json({ message: "Token inválido o expirado" });
  }
};
