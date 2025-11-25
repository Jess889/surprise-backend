export const requireRole = (...roles) => {
  const allowed = new Set(roles.map(r => String(r).toLowerCase()));
  return (req, res, next) => {
    const role = String(req.role || "").toLowerCase();
    if (!allowed.has(role)) {
      return res.status(403).json({ message: "No tienes permisos para este recurso" });
    }
    next();
  };
};
