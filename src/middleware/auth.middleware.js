import jwt from "jsonwebtoken";
export const ensureAuth = (req, res, next) => {
  try {
    const auth = req.headers.authorization || "";
    let token = null;

    if (auth.startsWith("Bearer ")) {
      token = auth.split(" ")[1];
    } else if (req.cookies?.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ ok: false, message: "Token no enviado" });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload?.id) {
      return res.status(401).json({ ok: false, message: "Token inválido" });
    }

    req.user = payload; 
    next();
  } catch (err) {
    return res.status(401).json({ ok: false, message: "No autorizado", error: err.message });
  }
};
