const express = require("express");
const { z } = require("zod");
const db = require("../db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

let ensured = false;
function ensureTables(cb) {
  if (ensured) return cb();
  db.query(
    `CREATE TABLE IF NOT EXISTS avisos (
      id INT AUTO_INCREMENT PRIMARY KEY,
      teacher_id INT NOT NULL,
      ano INT NOT NULL,
      disciplina VARCHAR(100) NOT NULL,
      turma_id INT NULL,
      titulo VARCHAR(200) NOT NULL,
      conteudo TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (teacher_id) REFERENCES usuarios(id) ON DELETE CASCADE,
      FOREIGN KEY (turma_id) REFERENCES turmas(id) ON DELETE SET NULL
    )`,
    (e) => {
      if (e) return cb(e);
      ensured = true;
      cb();
    }
  );
}

const createSchema = z.object({
  ano: z.number().int().positive(),
  disciplina: z.string().min(1).max(100),
  turmaId: z.number().int().positive().optional().nullable(),
  titulo: z.string().min(1).max(200),
  conteudo: z.string().min(1).max(5000),
});

// GET /api/notices?year=1&subject=Biologia
router.get("/", requireAuth, (req, res) => {
  ensureTables((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar avisos" });

    const role = req.auth.role;
    const turmaId = Number(req.auth.turmaId || 0);
    const turmaAno = Number(req.auth.turmaAno || 0);

    const year = req.query?.year != null ? Number(req.query.year) : null;
    const subject = req.query?.subject ? String(req.query.subject) : null;

    if (role === "aluno") {
      const effectiveYear = year || turmaAno || null;
      if (!effectiveYear) return res.json({ avisos: [] });
      const params = [effectiveYear];
      let where = "WHERE a.ano=?";
      if (subject) {
        where += " AND a.disciplina=?";
        params.push(subject);
      }
      // notices can be global by year (turma_id null) or specific to student's turma_id
      if (turmaId) {
        where += " AND (a.turma_id IS NULL OR a.turma_id=?)";
        params.push(turmaId);
      } else {
        where += " AND a.turma_id IS NULL";
      }

      return db.query(
        `SELECT a.id, a.ano, a.disciplina, a.turma_id AS turmaId, a.titulo, a.conteudo, a.created_at, u.nome AS professor_nome
         FROM avisos a
         JOIN usuarios u ON u.id = a.teacher_id
         ${where}
         ORDER BY a.created_at DESC`,
        params,
        (err, rows) => {
          if (err) return res.status(500).json({ error: "Erro ao buscar avisos" });
          res.json({ avisos: rows });
        }
      );
    }

    // professor/admin/gestor: list own or all (admin/gestor)
    if (role === "professor") {
      const params = [Number(req.auth.userId)];
      let where = "WHERE a.teacher_id=?";
      if (year) {
        where += " AND a.ano=?";
        params.push(year);
      }
      if (subject) {
        where += " AND a.disciplina=?";
        params.push(subject);
      }
      return db.query(
        `SELECT a.id, a.ano, a.disciplina, a.turma_id AS turmaId, a.titulo, a.conteudo, a.created_at
         FROM avisos a
         ${where}
         ORDER BY a.created_at DESC`,
        params,
        (err, rows) => {
          if (err) return res.status(500).json({ error: "Erro ao buscar avisos" });
          res.json({ avisos: rows });
        }
      );
    }

    return db.query(
      `SELECT a.id, a.ano, a.disciplina, a.turma_id AS turmaId, a.titulo, a.conteudo, a.created_at, u.nome AS professor_nome
       FROM avisos a
       JOIN usuarios u ON u.id = a.teacher_id
       ORDER BY a.created_at DESC`,
      (err, rows) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar avisos" });
        res.json({ avisos: rows });
      }
    );
  });
});

// POST /api/notices (prof/admin)
router.post("/", requireAuth, requireRole("professor", "admin"), (req, res) => {
  ensureTables((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar avisos" });
    const parsed = createSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });
    const teacherId = Number(req.auth.userId);
    const { ano, disciplina, turmaId, titulo, conteudo } = parsed.data;

    db.query(
      "INSERT INTO avisos (teacher_id, ano, disciplina, turma_id, titulo, conteudo) VALUES (?,?,?,?,?,?)",
      [teacherId, ano, disciplina, turmaId || null, titulo, conteudo],
      (err, r) => {
        if (err) return res.status(500).json({ error: "Erro ao criar aviso" });
        res.json({ ok: true, id: r.insertId });
      }
    );
  });
});

// PUT /api/notices/:id (prof/admin)
router.put("/:id", requireAuth, requireRole("professor", "admin"), (req, res) => {
  ensureTables((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar avisos" });
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: "id inválido" });
    const parsed = createSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });
    const teacherId = Number(req.auth.userId);
    const role = req.auth.role;
    const { ano, disciplina, turmaId, titulo, conteudo } = parsed.data;

    const sql =
      role === "admin"
        ? "UPDATE avisos SET ano=?, disciplina=?, turma_id=?, titulo=?, conteudo=? WHERE id=?"
        : "UPDATE avisos SET ano=?, disciplina=?, turma_id=?, titulo=?, conteudo=? WHERE id=? AND teacher_id=?";
    const params =
      role === "admin"
        ? [ano, disciplina, turmaId || null, titulo, conteudo, id]
        : [ano, disciplina, turmaId || null, titulo, conteudo, id, teacherId];

    db.query(sql, params, (err, r) => {
      if (err) return res.status(500).json({ error: "Erro ao atualizar aviso" });
      res.json({ ok: true, affected: r.affectedRows });
    });
  });
});

// DELETE /api/notices/:id (prof/admin)
router.delete("/:id", requireAuth, requireRole("professor", "admin"), (req, res) => {
  ensureTables((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar avisos" });
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: "id inválido" });
    const teacherId = Number(req.auth.userId);
    const role = req.auth.role;
    const sql = role === "admin" ? "DELETE FROM avisos WHERE id=?" : "DELETE FROM avisos WHERE id=? AND teacher_id=?";
    const params = role === "admin" ? [id] : [id, teacherId];
    db.query(sql, params, (err, r) => {
      if (err) return res.status(500).json({ error: "Erro ao remover aviso" });
      res.json({ ok: true, affected: r.affectedRows });
    });
  });
});

module.exports = router;

