const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { z } = require("zod");
const db = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") throw new Error("JWT_SECRET is not set");
  return "dev-secret-change-me";
}

const loginSchema = z.object({
  email: z.string().min(1),
  senha: z.string().min(1),
});

function signUser(user) {
  const payload = {
    userId: user.id,
    role: user.role,
    turmaId: user.turma_id ?? null,
    turmaNome: user.turma_nome ?? null,
    turmaAno: user.turma_ano ?? null,
    email: user.email,
    nome: user.nome,
    departamento: user.departamento ?? null,
    disciplina: user.disciplina ?? null,
  };
  const token = jwt.sign(payload, getJwtSecret(), { expiresIn: "12h" });
  return { token, user: payload };
}

// POST /api/auth/login
router.post("/login", (req, res) => {
  const parsed = loginSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });
  const { email, senha } = parsed.data;

  db.query(
    `SELECT u.*, t.nome AS turma_nome, t.ano AS turma_ano
     FROM usuarios u
     LEFT JOIN turmas t ON t.id = u.turma_id
     WHERE u.email = ?
     LIMIT 1`,
    [email],
    async (err, results) => {
    if (err) return res.status(500).json({ error: "Erro no servidor" });
    if (!results || results.length === 0) return res.status(401).json({ error: "Usuário ou senha inválidos" });

    const u = results[0];
    const stored = String(u.senha ?? "");

    // Legacy support: accept plain-text passwords from seed data.
    // If it matches, upgrade it to bcrypt hash on first login.
    let ok = false;
    const looksLikeBcrypt = stored.startsWith("$2a$") || stored.startsWith("$2b$") || stored.startsWith("$2y$");

    try {
      if (looksLikeBcrypt) {
        ok = await bcrypt.compare(senha, stored);
      } else {
        ok = senha === stored;
        if (ok) {
          const hash = await bcrypt.hash(senha, 10);
          db.query("UPDATE usuarios SET senha = ? WHERE id = ?", [hash, u.id], () => {});
          u.senha = hash;
        }
      }
    } catch {
      ok = false;
    }

    if (!ok) return res.status(401).json({ error: "Usuário ou senha inválidos" });

      const signed = signUser(u);
      return res.json(signed);
    }
  );
});

// GET /api/auth/me
router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: req.auth });
});

module.exports = router;

