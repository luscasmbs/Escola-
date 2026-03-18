const express = require("express");
const { z } = require("zod");
const db = require("../db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

let ensured = false;
function ensureTables(cb) {
  if (ensured) return cb();
  const stmts = [
    `CREATE TABLE IF NOT EXISTS materiais (
      id INT AUTO_INCREMENT PRIMARY KEY,
      teacher_id INT NOT NULL,
      titulo VARCHAR(200) NOT NULL,
      descricao TEXT NULL,
      disciplina VARCHAR(100) NOT NULL,
      tipo ENUM('book','summary','flashcards') NOT NULL,
      conteudo LONGTEXT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (teacher_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS material_turmas (
      material_id INT NOT NULL,
      turma_id INT NOT NULL,
      PRIMARY KEY (material_id, turma_id),
      FOREIGN KEY (material_id) REFERENCES materiais(id) ON DELETE CASCADE,
      FOREIGN KEY (turma_id) REFERENCES turmas(id) ON DELETE CASCADE
    )`,
  ];

  db.query(stmts[0], (e1) => {
    if (e1) return cb(e1);
    db.query(stmts[1], (e2) => {
      if (e2) return cb(e2);
      // Seed minimal content if empty (best-effort)
      db.query("SELECT COUNT(*) AS c FROM materiais", (e3, rows) => {
        if (!e3 && rows && rows[0] && Number(rows[0].c) === 0) {
          db.query(
            "SELECT id FROM usuarios WHERE email='prof@escola.com' LIMIT 1",
            (e4, urows) => {
              const teacherId = !e4 && urows && urows[0] ? urows[0].id : null;
              if (!teacherId) {
                ensured = true;
                return cb();
              }
              db.query(
                "INSERT INTO materiais (teacher_id, titulo, descricao, disciplina, tipo, conteudo) VALUES (?,?,?,?,?,?)",
                [
                  teacherId,
                  "Livro: Interpretação de Texto (Volume 1)",
                  "Material completo para 1º ano: técnicas, exemplos e exercícios.",
                  "Português",
                  "book",
                  "## Interpretação de Texto (Vol. 1)\n\n### 1. Objetivo\nAprender a identificar tema, tese, argumentos, inferências e relações de sentido.\n\n### 2. Estratégias\n- Leitura global (título, subtítulo, imagens)\n- Palavras-chave e campos semânticos\n- Marcadores discursivos (porém, portanto, além disso)\n\n### 3. Exercícios\n1) Identifique o tema do texto.\n2) Destaque duas ideias principais.\n3) Explique uma inferência possível.\n",
                ],
                (e5, r5) => {
                  if (!e5 && r5?.insertId) {
                    db.query(
                      "INSERT IGNORE INTO material_turmas (material_id, turma_id) SELECT ?, id FROM turmas WHERE nome IN ('1A','1B')",
                      [r5.insertId],
                      () => {}
                    );
                  }
                  ensured = true;
                  cb();
                }
              );
            }
          );
        } else {
          ensured = true;
          cb();
        }
      });
    });
  });
}

const createSchema = z.object({
  titulo: z.string().min(1).max(200),
  descricao: z.string().max(2000).optional().nullable(),
  disciplina: z.string().min(1).max(100),
  tipo: z.enum(["book", "summary", "flashcards"]),
  conteudo: z.string().optional().nullable(),
  turmas: z.array(z.number().int().positive()).min(1),
});

// GET /api/library
// aluno: materiais publicados na sua turma
// professor: materiais próprios (e admin: todos)
router.get("/", requireAuth, (req, res) => {
  ensureTables((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar biblioteca" });
    _handleList(req, res);
  });
});

function _handleList(req, res) {
  const { role, userId, turmaId, turmaAno } = req.auth;
  const year = req.query?.year != null ? Number(req.query.year) : null;
  const subject = req.query?.subject ? String(req.query.subject) : null;

  if (role === "aluno") {
    if (!turmaId) return res.json({ materiais: [] });
    const effectiveYear = year || turmaAno || null;
    if (!effectiveYear) return res.json({ materiais: [] });
    return db.query(
      `SELECT m.id, m.titulo, m.descricao, m.disciplina, m.tipo, m.created_at, u.nome AS professor_nome
       FROM material_turmas mt
       JOIN materiais m ON m.id = mt.material_id
       JOIN usuarios u ON u.id = m.teacher_id
       JOIN turmas t ON t.id = mt.turma_id
       WHERE t.ano=?
       ${subject ? "AND m.disciplina=?" : ""}
       ORDER BY m.created_at DESC`,
      subject ? [effectiveYear, subject] : [effectiveYear],
      (err, rows) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar materiais" });
        res.json({ materiais: rows });
      }
    );
  }

  if (role === "professor") {
    return db.query(
      `SELECT m.id, m.titulo, m.descricao, m.disciplina, m.tipo, m.created_at
       FROM materiais m
       WHERE m.teacher_id=?
       ORDER BY m.created_at DESC`,
      [userId],
      (err, rows) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar materiais" });
        res.json({ materiais: rows });
      }
    );
  }

  // admin/gestor: everything
  return db.query(
    `SELECT m.id, m.titulo, m.descricao, m.disciplina, m.tipo, m.created_at, u.nome AS professor_nome
     FROM materiais m
     JOIN usuarios u ON u.id = m.teacher_id
     ORDER BY m.created_at DESC`,
    (err, rows) => {
      if (err) return res.status(500).json({ error: "Erro ao buscar materiais" });
      res.json({ materiais: rows });
    }
  );
}

// GET /api/library/:id (auth required; filtered)
router.get("/:id", requireAuth, (req, res) => {
  ensureTables((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar biblioteca" });
    _handleGet(req, res);
  });
});

function _handleGet(req, res) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "id inválido" });

  const { role, userId, turmaId, turmaAno } = req.auth;
  const year = req.query?.year != null ? Number(req.query.year) : null;
  const effectiveYear = year || turmaAno || null;

  if (role === "aluno") {
    if (!turmaId || !effectiveYear) return res.status(404).json({ error: "Material não encontrado" });
    return db.query(
      `SELECT m.id, m.titulo, m.descricao, m.disciplina, m.tipo, m.conteudo, m.created_at, u.nome AS professor_nome
       FROM material_turmas mt
       JOIN materiais m ON m.id = mt.material_id
       JOIN usuarios u ON u.id = m.teacher_id
       JOIN turmas t ON t.id = mt.turma_id
       WHERE t.ano=? AND m.id=?
       LIMIT 1`,
      [effectiveYear, id],
      (err, rows) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar material" });
        if (!rows || rows.length === 0) return res.status(404).json({ error: "Material não encontrado" });
        res.json(rows[0]);
      }
    );
  }

  if (role === "professor") {
    return db.query(
      `SELECT m.id, m.titulo, m.descricao, m.disciplina, m.tipo, m.conteudo, m.created_at
       FROM materiais m
       WHERE m.id=? AND m.teacher_id=?
       LIMIT 1`,
      [id, userId],
      (err, rows) => {
        if (err) return res.status(500).json({ error: "Erro ao buscar material" });
        if (!rows || rows.length === 0) return res.status(404).json({ error: "Material não encontrado" });
        res.json(rows[0]);
      }
    );
  }

  // admin/gestor
  db.query(
    `SELECT m.id, m.titulo, m.descricao, m.disciplina, m.tipo, m.conteudo, m.created_at, u.nome AS professor_nome
     FROM materiais m
     JOIN usuarios u ON u.id=m.teacher_id
     WHERE m.id=?
     LIMIT 1`,
    [id],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "Erro ao buscar material" });
      if (!rows || rows.length === 0) return res.status(404).json({ error: "Material não encontrado" });
      res.json(rows[0]);
    }
  );
}

// POST /api/library (prof/admin)
router.post("/", requireAuth, requireRole("professor", "admin"), (req, res) => {
  ensureTables((e) => {
    if (e) return res.status(500).json({ error: "Erro ao inicializar biblioteca" });
    const parsed = createSchema.safeParse(req.body || {});
    if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });

    const teacherId = Number(req.auth.userId);
    const { titulo, descricao, disciplina, tipo, conteudo, turmas } = parsed.data;

    db.beginTransaction((err) => {
      if (err) return res.status(500).json({ error: "Falha ao iniciar transação" });

      db.query(
        "INSERT INTO materiais (teacher_id, titulo, descricao, disciplina, tipo, conteudo) VALUES (?,?,?,?,?,?)",
        [teacherId, titulo, descricao || null, disciplina, tipo, conteudo || null],
        (e1, r1) => {
          if (e1) return db.rollback(() => res.status(500).json({ error: "Erro ao criar material" }));
          const materialId = r1.insertId;
          const values = turmas.map((tid) => [materialId, tid]);
          db.query("INSERT INTO material_turmas (material_id, turma_id) VALUES ?", [values], (e2) => {
            if (e2) return db.rollback(() => res.status(500).json({ error: "Erro ao vincular turmas" }));
            db.commit((e3) => {
              if (e3) return db.rollback(() => res.status(500).json({ error: "Erro ao finalizar" }));
              res.json({ ok: true, id: materialId });
            });
          });
        }
      );
    });
  });
});

module.exports = router;

