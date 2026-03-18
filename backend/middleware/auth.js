const jwt = require("jsonwebtoken");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET is not set");
  return "dev-secret-change-me";
}

function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "Missing bearer token" });
    }
    const payload = jwt.verify(token, getJwtSecret());
    req.auth = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
}

function requireRole(...roles) {
  const allowed = new Set(roles.flat());
  return (req, res, next) => {
    const role = req.auth?.role;
    if (!role || !allowed.has(role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    return next();
  };
}

function requireSameUserOrRole({ param = "userId", roles = [] } = {}) {
  const allowed = new Set(roles);
  return (req, res, next) => {
    const auth = req.auth;
    if (!auth) return res.status(401).json({ error: "Unauthorized" });

    const idFromParam = Number(req.params[param] ?? req.body?.[param] ?? req.body?.alunoId);
    if (allowed.has(auth.role)) return next();
    if (!idFromParam || Number(auth.userId) !== idFromParam) {
      return res.status(403).json({ error: "Forbidden" });
    }
    return next();
  };
}

module.exports = {
  requireAuth,
  requireRole,
  requireSameUserOrRole,
};

