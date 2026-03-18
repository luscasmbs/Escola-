const express = require("express");
const { z } = require("zod");
const db = require("../db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

let ensured = false;
function ensureTable(cb) {
  if (ensured) return cb();
  db.query(
    `CREATE TABLE IF NOT EXISTS flashcards (
      id INT AUTO_INCREMENT PRIMARY KEY,
      teacher_id INT NOT NULL,
      turma_id INT NOT NULL,
      disciplina VARCHAR(100) NOT NULL,
      topico VARCHAR(100) NULL,
      frente TEXT NOT NULL,
      verso TEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (teacher_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (turma_id) REFERENCES turmas(id) ON DELETE CASCADE
    )`,
    (e) => {
      if (e) return cb(e);
      ensured = true;
      cb();
    }
  );
}

// GET /api/flashcards
// aluno: cards da sua turma
// professor: cards criados por ele (ou filtrados por turma via query)
router.get("/", requireAuth, (req, res) => {
  ensureTable((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar flashcards" });
    const { role, userId, turmaId } = req.auth;
    const turmaQuery = req.query?.turmaId ? Number(req.query.turmaId) : null;

    if (role === "aluno") {
      if (!turmaId) return res.json({ cards: [] });
      return db.query(
        `SELECT id, turma_id AS turmaId, disciplina, topico, frente, verso, created_at
         FROM flashcards
         WHERE turma_id=?
         ORDER BY created_at DESC`,
        [turmaId],
        (err, rows) => {
          if (err) return res.status(500).json({ error: "Erro ao buscar flashcards" });
          res.json({ cards: rows });
        }
      );
    }

    if (role === "professor") {
      const params = [userId];
      let where = "WHERE teacher_id=?";
      if (turmaQuery) {
        where += " AND turma_id=?";
        params.push(turmaQuery);
      }
      return db.query(
        `SELECT id, turma_id AS turmaId, disciplina, topico, frente, verso, created_at
         FROM flashcards
         ${where}
         ORDER BY created_at DESC`,
        params,
        (err, rows) => {
          if (err) return res.status(500).json({ error: "Erro ao buscar flashcards" });
          res.json({ cards: rows });
        }
      );
    }

    // admin/gestor
    return db.query(
      `SELECT id, turma_id AS turmaId, disciplina, topico, frente, verso, created_at
       FROM flashcards
       ORDER BY created_at DESC`,
      (err, rows) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar flashcards" });
        res.json({ cards: rows });
      }
    );
  });
});

const createSchema = z.object({
  turmaId: z.number().int().positive(),
  disciplina: z.string().min(1).max(100),
  topico: z.string().max(100).optional().nullable(),
  frente: z.string().min(1),
  verso: z.string().optional().nullable(),
});

const bulkSchema = z.object({
  cards: z.array(createSchema).min(1),
});

// POST /api/flashcards  (prof/admin) - create one
router.post("/", requireAuth, requireRole("professor", "admin"), (req, res) => {
  ensureTable((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar flashcards" });
    const parsed = createSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });
    const teacherId = Number(req.auth.userId);
    const { turmaId, disciplina, topico, frente, verso } = parsed.data;

    db.query(
      "INSERT INTO flashcards (teacher_id, turma_id, disciplina, topico, frente, verso) VALUES (?,?,?,?,?,?)",
      [teacherId, turmaId, disciplina, topico || null, frente, verso || null],
      (err, r) => {
        if (err) return res.status(500).json({ error: "Erro ao criar flashcard" });
        res.json({ ok: true, id: r.insertId });
      }
    );
  });
});

// POST /api/flashcards/sync (prof/admin) - bulk create (for pending queue)
router.post("/sync", requireAuth, requireRole("professor", "admin"), (req, res) => {
  ensureTable((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar flashcards" });
    const parsed = bulkSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });
    const teacherId = Number(req.auth.userId);
    const values = parsed.data.cards.map((c) => [teacherId, c.turmaId, c.disciplina, c.topico || null, c.frente, c.verso || null]);
    db.query(
      "INSERT INTO flashcards (teacher_id, turma_id, disciplina, topico, frente, verso) VALUES ?",
      [values],
      (err, r) => {
        if (err) return res.status(500).json({ error: "Erro ao sincronizar flashcards" });
        res.json({ ok: true, inserted: r.affectedRows });
      }
    );
  });
});

// DELETE /api/flashcards/:id (prof/admin) - ownership enforced (admin bypass)
router.delete("/:id", requireAuth, requireRole("professor", "admin"), (req, res) => {
  ensureTable((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar flashcards" });
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: "id inválido" });
    const teacherId = Number(req.auth.userId);
    const role = req.auth.role;

    const sql = role === "admin" ? "DELETE FROM flashcards WHERE id=?" : "DELETE FROM flashcards WHERE id=? AND teacher_id=?";
    const params = role === "admin" ? [id] : [id, teacherId];

    db.query(sql, params, (err, r) => {
      if (err) return res.status(500).json({ error: "Erro ao remover flashcard" });
      res.json({ ok: true, affected: r.affectedRows });
    });
  });
});

module.exports = router;

